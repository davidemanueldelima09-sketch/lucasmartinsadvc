"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE, requireOrg, requireUser } from "@/lib/auth/context";
import { friendlyDbError } from "@/lib/errors";
import { BUY_NOW_COOKIE } from "@/lib/plan-intent";
import { isValidDocument, onlyDigits } from "@/lib/utils/document";
import { recordAcceptance } from "@/lib/legal";
import { isValidSlug } from "@/lib/utils/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { REF_COOKIE, parseRefCode } from "@/lib/referral";

export type OnboardingState = { error?: string; fields?: Record<string, string> };

const schema = z.object({
  name: z.string().trim().min(2, "Informe o nome da empresa").max(120),
  slug: z.string().trim().toLowerCase().refine(isValidSlug, "Use de 3 a 40 letras minúsculas, números ou hífen"),
  segment: z.string().regex(/^[a-z0-9_]{2,40}$/, "Escolha um segmento"),
  document: z
    .string()
    .optional()
    .transform((v) => (v ? onlyDigits(v) : ""))
    .refine((v) => !v || isValidDocument(v), "CNPJ/CPF inválido"),
});

export async function createOrganization(_: OnboardingState, fd: FormData): Promise<OnboardingState> {
  const user = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    parsed.error.issues.forEach((i) => (fields[String(i.path[0])] ??= i.message));
    return { error: "Revise os campos.", fields };
  }
  if (fd.get("accept") === "on") await recordAcceptance(user.id, ["terms", "privacy"]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_organization", {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_segment_code: parsed.data.segment,
    p_document: parsed.data.document || undefined,
    p_module_keys: [],
  });
  if (error) {
    if (error.code === "23505") return { error: "Este endereço já está em uso.", fields: { slug: "Escolha outro endereço" } };
    if (error.code === "23514") return { error: "Este endereço é reservado.", fields: { slug: "Endereço reservado" } };
    return { error: friendlyDbError(error) };
  }
  const jar = await cookies();
  // Indicação: o banco valida tudo (auto-indicação, parceiro aprovado, empresa em avaliação)
  const ref = parseRefCode(jar.get(REF_COOKIE)?.value);
  if (ref) {
    await createAdminClient().rpc("attach_referral", { p_org: data as string, p_code: ref });
    jar.delete(REF_COOKIE);
  }
  jar.set(ORG_COOKIE, data as string, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/onboarding/modulos");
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
    const jar = await cookies();
    if (jar.get(BUY_NOW_COOKIE)) {
      jar.delete(BUY_NOW_COOKIE);
      redirect("/app/configuracoes/assinatura?ok=done");
    }
    redirect("/app?ok=done");
  }
  redirect("/app/configuracoes/modulos?ok=updated");
}
