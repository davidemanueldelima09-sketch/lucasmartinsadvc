"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { superadminEmails } from "@/lib/env";
import { cookies } from "next/headers";
import { recordAcceptance } from "@/lib/legal";
import { getOrgContext, panelRedirect } from "@/lib/auth/context";
import { BUY_NOW_COOKIE, PLAN_INTENT_COOKIE, intentCookieOptions, parsePlanIntent, planIntentQuery } from "@/lib/plan-intent";

export type AuthState = { error?: string; info?: string; fields?: Record<string, string> };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido"),
  password: z.string().min(1, "Informe a senha"),
  next: z.string().optional(),
});

function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/app";
}

export async function login(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, password, next } = parsed.data;

  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}`, 20, 300)) || !(await rateLimit(`login:${email}`, 8, 300))) {
    return { error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { error: error?.code === "email_not_confirmed" ? "Confirme seu e-mail antes de entrar." : "E-mail ou senha incorretos." };
  }

  // Bootstrap de superadmin por variável de ambiente (sem UI para isso)
  if (superadminEmails().includes(email)) {
    await createAdminClient().from("profiles").update({ is_superadmin: true }).eq("id", data.user.id);
  }
  await createAdminClient().from("audit_logs").insert({ actor_id: data.user.id, action: "login", entity: "auth", summary: `Login de ${email}`, ip });

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    redirect(`/login/verificar?next=${encodeURIComponent(safeNext(next))}`);
  }
  redirect(await loginDestination(safeNext(next)));
}

/** Destino final do login: quem não pode abrir o painel vai direto ao bloqueio/onboarding (sem redirect em cadeia). */
async function loginDestination(next: string) {
  const path = next.split(/[?#]/)[0];
  if (path !== "/app" && !path.startsWith("/app/")) return next;
  const ctx = await getOrgContext();
  if (!ctx) return next;
  return panelRedirect(ctx, path) ?? next;
}

const signupSchema = z.object({
  full_name: z.string().trim().min(3, "Informe seu nome completo").max(120),
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido"),
  password: z
    .string()
    .min(10, "A senha precisa de ao menos 10 caracteres")
    .max(72)
    .regex(/[A-Za-z]/, "Inclua letras")
    .regex(/\d/, "Inclua números"),
  terms: z.literal("on", { error: "Aceite os termos para continuar" }),
});

export async function signup(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    parsed.error.issues.forEach((i) => (fields[String(i.path[0])] ??= i.message));
    return { error: "Revise os campos.", fields };
  }
  const { full_name, email, password } = parsed.data;
  const intent = parsePlanIntent(fd.get("plano"), fd.get("ciclo"));
  const buyNow = fd.get("assinar") === "1";
  const next = `/onboarding/plano${planIntentQuery(intent, buyNow)}`;
  const ip = await clientIp();
  if (!(await rateLimit(`signup:${ip}`, 5, 3600))) {
    return { error: "Limite de cadastros atingido para esta rede. Tente mais tarde." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name }, emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) {
    if (error.code === "user_already_exists") return { error: "Já existe uma conta com este e-mail. Entre ou recupere a senha." };
    if (error.code === "weak_password") return { error: "Senha fraca. Use uma combinação mais forte." };
    return { error: "Não foi possível criar a conta agora." };
  }
  if (data.user) await recordAcceptance(data.user.id, ["terms", "privacy"]);
  if (intent) {
    (await cookies()).set(PLAN_INTENT_COOKIE, `${intent.plan}:${intent.cycle}`, intentCookieOptions);
  }
  if (buyNow) (await cookies()).set(BUY_NOW_COOKIE, "1", intentCookieOptions);
  if (!data.session) {
    return { info: `Enviamos um link de confirmação para ${email}. Abra-o para continuar.` };
  }
  redirect(next);
}

export async function requestPasswordReset(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = z.string().trim().toLowerCase().email().safeParse(fd.get("email"));
  if (!email.success) return { error: "Informe um e-mail válido" };
  const ip = await clientIp();
  if (!(await rateLimit(`reset:${ip}`, 5, 3600))) return { error: "Muitas solicitações. Tente mais tarde." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/app/configuracoes/perfil` });
  // Resposta idêntica exista ou não a conta (evita enumeração de usuários)
  return { info: "Se houver uma conta com este e-mail, você receberá as instruções em instantes." };
}
