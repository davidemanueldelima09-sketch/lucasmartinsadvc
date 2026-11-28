import { redirect } from "next/navigation";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { checkAiAccess } from "@/lib/ai/service";
import { isAiConfigured } from "@/lib/env";
import { AiChat, type ChatMessage } from "@/components/ai/chat";

export const metadata = { title: "NEXORA AI" };

export default async function AiPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const ctx = await requireModule("ai", "ai.use");
  const { c } = await searchParams;
  const supabase = await createClient();

  const { data: conversations } = await supabase
    .from("ai_conversations")
    .select("id, title, updated_at")
    .eq("organization_id", ctx.org.id)
    .eq("user_id", ctx.user.id)
    .order("updated_at", { ascending: false })
    .limit(50);

  let messages: ChatMessage[] = [];
  const active = c && /^[0-9a-f-]{36}$/i.test(c) ? (conversations ?? []).find((x) => x.id === c) : undefined;
  if (c && !active) redirect("/app/ia");
  if (active) {
    const { data } = await supabase
      .from("ai_messages")
      .select("id, role, content, tools_used, created_at")
      .eq("organization_id", ctx.org.id)
      .eq("conversation_id", active.id)
      .order("created_at", { ascending: true })
      .limit(200);
    messages = (data ?? []) as ChatMessage[];
  }

  const access = await checkAiAccess(ctx, { skipConfig: true });
  const limit = ctx.subscription?.plan.ai_messages_month ?? 0;
  const used = access.used ?? 0;

  return (
    <AiChat
      key={active?.id ?? "new"}
      conversations={conversations ?? []}
      activeId={active?.id ?? null}
      initialMessages={messages}
      configured={isAiConfigured()}
      blockedReason={access.ok ? null : access.status === 429 || access.status === 403 ? access.error : null}
      usage={{ used, limit }}
      firstName={ctx.profile.full_name.split(" ")[0] ?? ""}
    />
  );
}
