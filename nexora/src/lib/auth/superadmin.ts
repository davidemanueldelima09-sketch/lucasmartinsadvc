import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "./context";
import { createClient } from "@/lib/supabase/server";

/**
 * Exige superadmin. Responde 404 (não 403) para não revelar a existência da área.
 * A flag is_superadmin só muda via service_role (trigger protect_profile_privileges).
 */
export const requireSuperadmin = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("is_superadmin, full_name").eq("id", user.id).single();
  if (!data?.is_superadmin) notFound();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") {
    if (aal?.nextLevel === "aal2") redirect("/login/verificar?next=/admin");
    redirect("/app/configuracoes/perfil?mfa=obrigatorio");
  }
  return { id: user.id, email: user.email ?? "", name: data.full_name };
});
