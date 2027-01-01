"use server";

import { requireSuperadmin } from "@/lib/auth/superadmin";
import { rateLimit } from "@/lib/rate-limit";
import { validateSearch } from "@/lib/prospecting";
import { searchProspects, type ProspectResult } from "@/lib/prospecting-server";

/** Busca chamada pela tela (a página abre na hora e a busca roda em segundo plano). */
export async function runProspectSearch(input: { uf?: string; cidade?: string; segmento?: string; q?: string }): Promise<ProspectResult> {
  const admin = await requireSuperadmin();
  const search = validateSearch({ uf: String(input.uf ?? ""), city: String(input.cidade ?? ""), category: String(input.segmento ?? ""), q: String(input.q ?? "") });
  if (!search) return { ok: false, error: "Escolha um segmento e um estado da lista.", details: [] };
  if (!(await rateLimit(`prospect:${admin.id}`, 30, 600, true))) return { ok: false, error: "Muitas buscas seguidas. Espere alguns minutos.", details: [] };
  return searchProspects(search);
}
