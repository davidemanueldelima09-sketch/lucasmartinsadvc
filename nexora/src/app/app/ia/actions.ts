"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

export async function deleteConversation(fd: FormData) {
  const ctx = await requireOrg();
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/app/ia");
  const supabase = await createClient();
  // RLS: apenas o dono pode excluir; filtro explícito por org e usuário
  await supabase.from("ai_conversations").delete().eq("id", id).eq("organization_id", ctx.org.id).eq("user_id", ctx.user.id);
  revalidatePath("/app/ia");
  redirect("/app/ia?ok=deleted");
}
