"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE } from "@/lib/auth/context";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(ORG_COOKIE);
  redirect("/login");
}

/** Troca a organização ativa — só aceita organizações das quais o usuário é membro. */
export async function switchOrganization(fd: FormData) {
  const orgId = String(fd.get("org") ?? "");
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect("/login");
  const { data } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("organization_id", orgId)
    .eq("user_id", user.user.id)
    .eq("status", "active")
    .maybeSingle();
  if (!data) redirect("/app?erro=permissao");
  (await cookies()).set(ORG_COOKIE, orgId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  await supabase.from("profiles").update({ last_organization_id: orgId }).eq("id", user.user.id);
  revalidatePath("/app", "layout");
  redirect("/app");
}

export async function markNotificationsRead() {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return;
  const { data: list } = await supabase.from("notifications").select("id").limit(100);
  if (list?.length) {
    await supabase
      .from("notification_reads")
      .upsert(list.map((n) => ({ notification_id: n.id, user_id: user.user!.id })), { onConflict: "notification_id,user_id", ignoreDuplicates: true });
  }
  revalidatePath("/app", "layout");
}
