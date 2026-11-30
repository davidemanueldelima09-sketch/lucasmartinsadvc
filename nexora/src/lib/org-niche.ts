import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getNiche, type Niche } from "@/lib/niches";

/** Nicho da empresa. Consulta isolada: se a coluna ainda não existir no banco, devolve undefined. */
export async function getOrgNiche(orgId: string): Promise<Niche | undefined> {
  const supabase = await createClient();
  const { data } = await supabase.from("organizations").select("niche").eq("id", orgId).maybeSingle();
  return getNiche((data as { niche?: string | null } | null)?.niche);
}
