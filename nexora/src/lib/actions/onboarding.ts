"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE, requireOrg, requireUser } from "@/lib/auth/context";
import { friendlyDbError } from "@/lib/errors";
import { BUY_NOW_COOKIE, PLAN_INTENT_COOKIE, START_COOKIE, intentCookieOptions, parsePlanIntent, readPlanIntentCookie, readStartCookie } from "@/lib/plan-intent";
import { isValidDocument, onlyDigits } from "@/lib/utils/document";
import { recordAcceptance } from "@/lib/legal";
import { isValidSlug, slugFromName } from "@/lib/utils/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { REF_COOKIE, parseRefCode } from "@/lib/referral";
import { nicheMatchesSegment } from "@/lib/niches";

export type OnboardingState = { error?: string; fields?: Record<string, string> };

const schema = z.object({
  name: z.string().trim().min(2, "Informe o nome da empresa").max(120),
  // Opcional: sem domínio próprio o campo fica escondido e o endereço é gerado pelo nome
  slug: z.string().trim().toLowerCase().refine(isValidSlug, "Use de 3 a 40 letras minúsculas, números ou hífen").optional().or(z.literal("")),
  segment: z.string().regex(/^[a-z0-9_]{2,40}$/, "Escolha um segmento"),
  niche: z.string().regex(/^[a-z0-9-]{2,40}$/).optional().or(z.literal("")),
  document: z
    .string()
    .optional()
    .transform((v) => (v ? onlyDigits(v) : ""))
    .refine((v) => !v || isValidDocument(v), "CNPJ/CPF inválido"),
});

/** Passo 1: plano + "testar grátis" ou "assinar agora". Só guarda a escolha; nada é cobrado aqui. */
export async function choosePlan(fd: FormData) {
  await requireUser();
  const intent = parsePlanIntent(fd.get("plan"), fd.get("cycle"));
  const mode = readStartCookie(String(fd.get("mode") ?? ""));
  if (!intent || !mode) redirect("/onboarding/plano?erro=plano");
  const jar = await cookies();
  jar.set(PLAN_INTENT_COOKIE, `${intent.plan}:${intent.cycle}`, intentCookieOptions);
  jar.set(START_COOKIE, mode, intentCookieOptions);
  jar.delete(BUY_NOW_COOKIE);
  redirect("/onboarding");
}

export async function createOrganization(_: OnboardingState, fd: FormData): Promise<OnboardingState> {
  const user = await requireUser();
  const jar0 = await cookies();
  const start = readStartCookie(jar0.get(START_COOKIE)?.value);
  const intent = readPlanIntentCookie(jar0.get(PLAN_INTENT_COOKIE)?.value);
  if (!start || !intent) redirect("/onboarding/plano");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    parsed.error.issues.forEach((i) => (fields[String(i.path[0])] ??= i.message));
    return { error: "Revise os campos.", fields };
  }
  if (start === "subscribe" && !parsed.data.document) {
    return { error: "Revise os campos.", fields: { document: "Para assinar, informe o CNPJ ou CPF (vai na cobrança)" } };
  }
  if (fd.get("accept") === "on") await recordAcceptance(user.id, ["terms", "privacy"]);
  const supabase = await createClient();
  const chosen = parsed.data.slug || "";
  const create = (slug: string) => supabase.rpc("create_organization", {
    p_name: parsed.data.name,
    p_slug: slug,
    p_segment_code: parsed.data.segment,
    p_document: parsed.data.document || undefined,
    p_module_keys: [],
    p_plan_code: intent.plan,
    p_start: start,
  });
  let { data, error } = await create(chosen || slugFromName(parsed.data.name));
  // Endereço gerado pelo nome já em uso/reservado: tenta com um sufixo curto
  for (let i = 0; !chosen && error && (error.code === "23505" || error.code === "23514") && i < 4; i++) {
    ({ data, error } = await create(slugFromName(parsed.data.name, Math.random().toString(36).slice(2, 6))));
  }
  if (error) {
    if (chosen && error.code === "23505") return { error: "Este endereço já está em uso.", fields: { slug: "Escolha outro endereço" } };
    if (chosen && error.code === "23514") return { error: "Este endereço é reservado.", fields: { slug: "Endereço reservado" } };
    return { error: friendlyDbError(error) };
  }
  // Nicho (ex.: dentistas): só grava se combinar com o segmento. Falha aqui não impede o cadastro.
  const niche = parsed.data.niche;
  if (niche && nicheMatchesSegment(niche, parsed.data.segment)) {
    await supabase.from("organizations").update({ niche }).eq("id", data as string);
  }
  const jar = await cookies();
  // Indicação: o banco valida tudo (auto-indicação, parceiro aprovado, empresa em avaliação)
  const ref = parseRefCode(jar.get(REF_COOKIE)?.value);
  if (ref) {
    await createAdminClient().rpc("attach_referral", { p_org: data as string, p_code: ref });
    jar.delete(REF_COOKIE);
  }
  jar.set(ORG_COOKIE, data as string, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  jar.delete(START_COOKIE);
  // Assinar agora: paga antes de entrar. Teste: segue para os módulos.
  redirect(start === "subscribe" ? "/onboarding/pagamento" : "/onboarding/modulos");
}

export async function saveModules(_: OnboardingState, fd: FormData): Promise<OnboardingState> {
  const ctx = await requireOrg();
  if (!ctx.permissions.has("settings.manage")) return { error: "Apenas administradores podem alterar módulos." };
  const keys = fd.getAll("modules").map(String).filter((k) => /^[a-z0-9_]{2,40}$/.test(k));
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_modules", { p_org: ctx.org.id, p_module_keys: keys });
  if (error) return { error: friendlyDbError(error) };
  if (fd.get("_onboarding") === "1") {
    const { error: e2 } = await supabase.rpc("complete_onboarding", { p_org: ctx.org.id });
    if (e2) return { error: friendlyDbError(e2) };
    redirect("/app?ok=done");
  }
  redirect("/app/configuracoes/modulos?ok=updated");
}
