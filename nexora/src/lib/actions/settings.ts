"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireOrg, requireUser } from "@/lib/auth/context";
import { friendlyDbError } from "@/lib/errors";
import { isValidDocument, onlyDigits } from "@/lib/utils/document";
import { ROLES } from "@/lib/auth/permissions";
import type { OrgContext } from "@/lib/auth/context";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";
import { invitationEmail } from "@/lib/email/templates";
import { ROLE_LABEL, type Role } from "@/lib/auth/permissions";

function done(path: string, error?: { code?: string; message?: string } | null, ok = "updated"): never {
  if (error) redirect(`${path}?erro=${encodeURIComponent(friendlyDbError(error))}`);
  revalidatePath(path);
  redirect(`${path}?ok=${ok}`);
}

const orgSchema = z.object({
  name: z.string().trim().min(2).max(120),
  legal_name: z.string().trim().max(160).optional().transform((v) => v || null),
  document: z.string().optional().transform((v) => (v ? onlyDigits(v) : null)).refine((v) => !v || isValidDocument(v), "CNPJ/CPF inválido"),
  email: z.string().trim().email().optional().or(z.literal("")).transform((v) => v || null),
  phone: z.string().trim().max(30).optional().transform((v) => v || null),
  timezone: z.string().max(60),
  fiscal_year_start_month: z.coerce.number().int().min(1).max(12),
  low_stock_alerts: z.preprocess((v) => v === "on", z.boolean()),
  data_retention_days: z.coerce.number().int().min(180).max(3650),
});

export async function updateOrganization(fd: FormData) {
  const ctx = await requireOrg();
  const path = "/app/configuracoes";
  if (!ctx.permissions.has("settings.manage")) done(path, { code: "42501" });
  const raw = Object.fromEntries(fd);
  const parsed = orgSchema.safeParse({ ...raw, low_stock_alerts: raw.low_stock_alerts ?? "off" });
  if (!parsed.success) done(path, { code: "22023", message: parsed.error.issues[0].message });
  const { timezone, fiscal_year_start_month, low_stock_alerts, data_retention_days, ...org } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("organizations").update(org).eq("id", ctx.org.id);
  if (error) done(path, error);
  const { error: e2 } = await supabase
    .from("organization_settings")
    .update({ timezone, fiscal_year_start_month, low_stock_alerts, data_retention_days })
    .eq("organization_id", ctx.org.id);
  done(path, e2);
}

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  role: z.enum(ROLES).refine((r) => r !== "owner", "Papel inválido"),
});

export async function inviteMember(fd: FormData) {
  const ctx = await requireOrg();
  const path = "/app/configuracoes/usuarios";
  if (!ctx.permissions.has("members.manage")) done(path, { code: "42501" });
  const parsed = inviteSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) done(path, { code: "22023", message: parsed.error.issues[0].message });
  if (!(await rateLimit(`invite:${ctx.org.id}`, 30, 3600))) done(path, { code: "54000", message: "Limite de convites por hora atingido." });

  const supabase = await createClient();
  const [{ count: members }, { count: pending }] = await Promise.all([
    supabase.from("organization_members").select("user_id", { count: "exact", head: true }).eq("organization_id", ctx.org.id).eq("status", "active"),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("organization_id", ctx.org.id).is("accepted_at", null).is("revoked_at", null),
  ]);
  const max = ctx.subscription?.plan.max_users ?? 1;
  if ((members ?? 0) + (pending ?? 0) >= max) {
    done(path, { code: "54000", message: `Seu plano permite até ${max} usuários. Faça upgrade para convidar mais pessoas.` });
  }
  const { data: inv, error } = await supabase
    .from("invitations")
    .insert({ organization_id: ctx.org.id, email: parsed.data.email, role: parsed.data.role, invited_by: ctx.user.id })
    .select("email, role, token, expires_at")
    .single();
  if (error?.code === "23505") done(path, { code: "23505", message: "Já existe um convite pendente para este e-mail." });
  if (error || !inv) done(path, error);
  const sent = await deliverInvitation(ctx, inv);
  revalidatePath(path);
  redirect(`${path}?aviso=${sent ? "convite-enviado" : "convite-link"}`);
}

/** Envia o e-mail de convite. Retorna false quando o e-mail não saiu (o link continua disponível para copiar). */
async function deliverInvitation(ctx: OrgContext, inv: { email: string; role: string; token: string; expires_at: string }) {
  const mail = invitationEmail({
    orgName: ctx.org.name,
    inviterName: ctx.profile.full_name || ctx.user.email,
    roleLabel: ROLE_LABEL[inv.role as Role] ?? inv.role,
    link: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/convite/${inv.token}`,
    expiresAt: inv.expires_at,
  });
  const res = await sendEmail({ to: inv.email, ...mail });
  return res.sent;
}

export async function resendInvitation(fd: FormData) {
  const ctx = await requireOrg();
  const path = "/app/configuracoes/usuarios";
  if (!ctx.permissions.has("members.manage")) done(path, { code: "42501" });
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) done(path, { code: "22023", message: "Convite inválido." });
  if (!(await rateLimit(`invite-resend:${ctx.org.id}:${id.data}`, 3, 3600))) {
    done(path, { code: "54000", message: "Este convite já foi reenviado várias vezes na última hora." });
  }
  const supabase = await createClient();
  const { data: inv } = await supabase
    .from("invitations")
    .select("email, role, token, expires_at")
    .eq("id", id.data)
    .eq("organization_id", ctx.org.id)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!inv) done(path, { code: "P0002", message: "Convite não encontrado ou expirado." });
  const sent = await deliverInvitation(ctx, inv);
  redirect(`${path}?aviso=${sent ? "convite-enviado" : "convite-link"}`);
}

export async function revokeInvitation(fd: FormData) {
  const ctx = await requireOrg();
  const id = z.string().uuid().parse(fd.get("id"));
  const supabase = await createClient();
  const { error } = await supabase.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("organization_id", ctx.org.id);
  done("/app/configuracoes/usuarios", error);
}

export async function changeMemberRole(fd: FormData) {
  const ctx = await requireOrg();
  const user = z.string().uuid().parse(fd.get("user"));
  const role = z.enum(ROLES).parse(fd.get("role"));
  const supabase = await createClient();
  const { error } = await supabase.from("organization_members").update({ role }).eq("organization_id", ctx.org.id).eq("user_id", user);
  done("/app/configuracoes/usuarios", error);
}

export async function removeMember(fd: FormData) {
  const ctx = await requireOrg();
  const user = z.string().uuid().parse(fd.get("user"));
  const supabase = await createClient();
  const { error } = await supabase.from("organization_members").delete().eq("organization_id", ctx.org.id).eq("user_id", user);
  done("/app/configuracoes/usuarios", error, "deleted");
}

export async function acceptInvitation(fd: FormData) {
  await requireUser();
  const token = z.string().regex(/^[0-9a-f]{48}$/).safeParse(fd.get("token"));
  if (!token.success) redirect("/app?erro=Convite%20inv%C3%A1lido");
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", { p_token: token.data });
  if (error) redirect(`/convite/${token.data}?erro=${encodeURIComponent(friendlyDbError(error))}`);
  redirect("/app?ok=done");
}

const profileSchema = z.object({ full_name: z.string().trim().min(2).max(120), phone: z.string().trim().max(30).optional().transform((v) => v || null) });

export async function updateProfile(fd: FormData) {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(fd));
  const path = "/app/configuracoes/perfil";
  if (!parsed.success) done(path, { code: "22023", message: parsed.error.issues[0].message });
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  done(path, error);
}

export async function changePassword(fd: FormData) {
  const user = await requireUser();
  const path = "/app/configuracoes/perfil";
  const pwd = z.string().min(10).max(72).regex(/[A-Za-z]/).regex(/\d/).safeParse(fd.get("password"));
  if (!pwd.success) done(path, { code: "22023", message: "A senha precisa de 10+ caracteres com letras e números." });
  if (fd.get("password") !== fd.get("confirm")) done(path, { code: "22023", message: "As senhas não conferem." });
  if (!(await rateLimit(`pwd:${user.id}:${await clientIp()}`, 5, 3600))) done(path, { code: "54000", message: "Muitas tentativas. Tente mais tarde." });
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: pwd.data });
  const reauth = error && (error.code === "reauthentication_needed" || /reauth/i.test(error.message));
  const weak = error && (error.code === "weak_password" || /weak|password should/i.test(error.message));
  done(path, error ? { code: "22023", message: reauth ? "Por segurança, saia e entre novamente para trocar a senha." : weak ? "Senha fraca: use ao menos 10 caracteres com letras e números." : "Não foi possível alterar a senha." } : null);
}
