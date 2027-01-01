import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { nexoraUserIds } from "./nexora-users";

/** Ids das contas do NEXORA (exclui contas do outro app que divide o mesmo Supabase). */
export async function loadNexoraUserIds(db: ReturnType<typeof createAdminClient>) {
  const [{ data: acc }, { data: mem }, { data: sup }] = await Promise.all([
    db.from("legal_acceptances").select("user_id").eq("document", "terms"),
    db.from("organization_members").select("user_id"),
    db.from("profiles").select("id").eq("is_superadmin", true),
  ]);
  return nexoraUserIds([acc ?? [], mem ?? [], (sup ?? []).map((p) => ({ user_id: p.id }))]);
}
