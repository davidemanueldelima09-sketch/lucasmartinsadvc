import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env, isAiConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrgContext } from "@/lib/auth/context";
import { rateLimit } from "@/lib/rate-limit";
import { runAgent, type ChatTurn } from "./agent";
import { checkLimit, monthlyUsage } from "./usage";
import { todayISO } from "./dates";

export type AiAccess =
  | { ok: true; used: number; limit: number }
  | { ok: false; status: number; error: string; used?: number; limit?: number };

/** Verifica todas as condições para usar a IA (permissão, módulo, configuração, plano). */
export async function checkAiAccess(ctx: OrgContext, opts: { skipConfig?: boolean } = {}): Promise<AiAccess> {
  if (!ctx.permissions.has("ai.use")) return { ok: false, status: 403, error: "Seu usuário não tem permissão para usar o NEXORA AI." };
  if (!ctx.modules.has("ai")) return { ok: false, status: 403, error: "O módulo NEXORA AI não está ativo para sua empresa." };
  const supabase = await createClient();
  const { data: settings } = await supabase.from("organization_settings").select("ai_enabled").eq("organization_id", ctx.org.id).maybeSingle();
  if (settings && !settings.ai_enabled) return { ok: false, status: 403, error: "O NEXORA AI foi desativado nas configurações da empresa." };
  if (!opts.skipConfig && !isAiConfigured()) return { ok: false, status: 503, error: "IA pendente de configuração: a chave da Anthropic ainda não foi definida no servidor." };
  const used = await monthlyUsage(createAdminClient(), ctx.org.id);
  const limit = ctx.subscription?.plan.ai_messages_month ?? 0;
  const check = checkLimit(used, limit);
  if (!check.allowed) return { ok: false, status: 429, error: check.message!, used, limit };
  return { ok: true, used, limit };
}

export async function answerQuestion(ctx: OrgContext, input: { conversationId?: string; message: string }) {
  const access = await checkAiAccess(ctx);
  if (!access.ok) return access;
  if (!(await rateLimit(`ai:${ctx.user.id}`, 12, 60))) {
    return { ok: false as const, status: 429, error: "Muitas perguntas em sequência. Aguarde um minuto." };
  }

  const supabase = await createClient();
  const admin = createAdminClient();

  // Conversa: existente (verificada via RLS: dono + org) ou nova
  let conversationId = input.conversationId;
  if (conversationId) {
    const { data: conv } = await supabase
      .from("ai_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("organization_id", ctx.org.id)
      .eq("user_id", ctx.user.id)
      .maybeSingle();
    if (!conv) return { ok: false as const, status: 404, error: "Conversa não encontrada." };
  } else {
    const title = input.message.replace(/\s+/g, " ").trim().slice(0, 80);
    const { data: conv, error } = await supabase
      .from("ai_conversations")
      .insert({ organization_id: ctx.org.id, user_id: ctx.user.id, title })
      .select("id")
      .single();
    if (error || !conv) return { ok: false as const, status: 500, error: "Não foi possível iniciar a conversa." };
    conversationId = conv.id;
  }

  const { data: past } = await supabase
    .from("ai_messages")
    .select("role, content")
    .eq("organization_id", ctx.org.id)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(16);
  const history: ChatTurn[] = ((past ?? []) as ChatTurn[]).reverse();

  // Persistência via service_role APÓS verificar dono/org acima (não há política de INSERT em ai_messages)
  await admin.from("ai_messages").insert({ organization_id: ctx.org.id, conversation_id: conversationId, role: "user", content: input.message });

  let result;
  try {
    result = await runAgent({
      client: new Anthropic({ apiKey: env().ANTHROPIC_API_KEY }),
      model: env().NEXORA_AI_MODEL,
      orgName: ctx.org.name,
      history,
      question: input.message,
      toolCtx: { db: supabase as never, orgId: ctx.org.id },
      today: todayISO(),
    });
  } catch (e) {
    const status = e instanceof Anthropic.RateLimitError ? 429 : e instanceof Anthropic.AuthenticationError ? 503 : 502;
    const error =
      status === 429 ? "O serviço de IA está sobrecarregado. Tente novamente em instantes."
      : status === 503 ? "A chave da IA configurada no servidor é inválida."
      : "O serviço de IA não respondeu. Tente novamente.";
    return { ok: false as const, status, error, conversationId };
  }

  const { data: saved } = await admin
    .from("ai_messages")
    .insert({ organization_id: ctx.org.id, conversation_id: conversationId, role: "assistant", content: result.text.slice(0, 20000), tools_used: result.toolsUsed })
    .select("id, created_at")
    .single();
  await Promise.all([
    admin.from("ai_usage").insert({
      organization_id: ctx.org.id, user_id: ctx.user.id, conversation_id: conversationId,
      model: result.model, input_tokens: result.inputTokens, output_tokens: result.outputTokens, tool_calls: result.toolCalls,
    }),
    supabase.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId).eq("organization_id", ctx.org.id),
  ]);

  return {
    ok: true as const,
    conversationId,
    message: { id: saved?.id ?? crypto.randomUUID(), role: "assistant" as const, content: result.text, tools_used: result.toolsUsed, created_at: saved?.created_at ?? new Date().toISOString() },
    usage: { used: access.used + 1, limit: access.limit },
  };
}
