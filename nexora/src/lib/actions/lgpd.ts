"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ORG_COOKIE, requireOrg, requireUser } from "@/lib/auth/context";
import { friendlyDbError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";

const PATH = "/app/configuracoes/privacidade";
function fail(msg: string): never {
  redirect(`${PATH}?erro=${encodeURIComponent(msg)}`);
}

/** Exclusão definitiva da empresa ativa (somente proprietário, confirmação pelo endereço). */
export async function deleteOrganization(fd: FormData) {
  const ctx = await requireOrg();
  if (ctx.role !== "owner") fail("Apenas o proprietário pode excluir a empresa.");
  const confirm = z.string().trim().min(1).max(60).safeParse(fd.get("confirm"));
  if (!confirm.success) fail("Digite o endereço da empresa para confirmar.");
  if (!(await rateLimit(`org-delete:${ctx.user.id}`, 5, 3600))) fail("Muitas tentativas. Tente mais tarde.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_organization", { p_org: ctx.org.id, p_confirm: confirm.data });
  if (error) fail(friendlyDbError(error));

  (await cookies()).delete(ORG_COOKIE);
  redirect(ctx.memberships.length > 1 ? "/app?ok=deleted" : "/onboarding");
}

/** Exclusão da conta do próprio usuário (direito de eliminação). */
export async function deleteMyAccount(fd: FormData) {
  const user = await requireUser();
  const typed = String(fd.get("confirm_email") ?? "").trim().toLowerCase();
  if (!typed || typed !== (user.email ?? "").toLowerCase()) fail("Digite exatamente o seu e-mail para confirmar.");
  if (!(await rateLimit(`account-delete:${user.id}`, 5, 3600))) fail("Muitas tentativas. Tente mais tarde.");

  const admin = createAdminClient();
  const { data: owned } = await admin.from("organization_members").select("organization_id, organizations(name)").eq("user_id", user.id).eq("role", "owner").eq("status", "active");
  for (const o of owned ?? []) {
    const { data: members } = await admin.from("organization_members").select("user_id, role").eq("organization_id", o.organization_id).eq("status", "active");
    const others = (members ?? []).filter((m) => m.user_id !== user.id);
    const otherOwners = others.filter((m) => m.role === "owner");
    const name = o.organizations?.name ?? "empresa";
    if (others.length > 0 && otherOwners.length === 0) {
      fail(`Você é o único proprietário de "${name}", que tem outros usuários. Transfira a propriedade em Usuários e permissões ou exclua a empresa antes.`);
    }
    if (others.length === 0) {
      fail(`Exclua antes a empresa "${name}" (você é o único usuário dela), para que os dados dela não fiquem sem responsável.`);
    }
  }

  await admin.from("audit_logs").insert({ actor_id: null, action: "delete", entity: "auth", entity_id: user.id, summary: "Conta de usuário excluída a pedido do titular (LGPD)" });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) fail("Não foi possível excluir a conta agora. Tente novamente ou fale com o suporte.");

  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(ORG_COOKIE);
  redirect("/?conta=excluida");
}
