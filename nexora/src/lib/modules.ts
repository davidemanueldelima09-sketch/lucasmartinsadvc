import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ModuleChoice = {
  key: string; name: string; description: string; icon: string; category: string;
  min_plan_rank: number; is_core: boolean; level: "essential" | "recommended" | "optional" | null; reason: string | null; enabled: boolean;
};

/** Catálogo de módulos com recomendação do segmento e estado atual da empresa. */
/** `nicheModules.keys`: módulos que os atalhos do nicho usam; viram essenciais (ex.: dentista precisa de Vendas para o orçamento de tratamento). `keysInPlan`: idem, mas só quando o plano (`planRank`) inclui o módulo. */
export async function moduleChoices(orgId: string, segmentId: string | null, nicheModules?: { keys: string[]; keysInPlan: string[]; planRank: number; reason: string }): Promise<ModuleChoice[]> {
  const supabase = await createClient();
  const [{ data: mods }, { data: recs }, { data: enabled }] = await Promise.all([
    supabase.from("modules").select("id, key, name, description, icon, category, min_plan_rank, is_core").order("sort_order"),
    segmentId
      ? supabase.from("segment_module_recommendations").select("module_id, level, reason").eq("segment_id", segmentId)
      : Promise.resolve({ data: [] as { module_id: string; level: "essential" | "recommended" | "optional"; reason: string }[] }),
    supabase.from("organization_modules").select("module_id").eq("organization_id", orgId).eq("enabled", true),
  ]);
  const recMap = new Map((recs ?? []).map((r) => [r.module_id, r]));
  const on = new Set((enabled ?? []).map((e) => e.module_id));
  return (mods ?? []).map((m) => {
    const rec = recMap.get(m.id);
    const fromNiche = !m.is_core && rec?.level !== "essential" && !!nicheModules
      && (nicheModules.keys.includes(m.key) || (nicheModules.keysInPlan.includes(m.key) && m.min_plan_rank <= nicheModules.planRank));
    return {
      key: m.key, name: m.name, description: m.description, icon: m.icon, category: m.category,
      min_plan_rank: m.min_plan_rank, is_core: m.is_core,
      level: fromNiche ? "essential" : rec?.level ?? null,
      reason: fromNiche ? nicheModules!.reason : rec?.reason ?? null,
      enabled: on.has(m.id),
    };
  });
}
