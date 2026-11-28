import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CatalogItem } from "@/components/business/add-item-form";

export async function loadCatalog(orgId: string, opts: { services?: boolean; useCost?: boolean } = {}): Promise<CatalogItem[]> {
  const supabase = await createClient();
  const [{ data: products }, { data: services }] = await Promise.all([
    supabase.from("products").select("id, name, price, cost, unit").eq("organization_id", orgId).eq("is_active", true).order("name").limit(1000),
    opts.services === false
      ? Promise.resolve({ data: [] as { id: string; name: string; price: number }[] })
      : supabase.from("services").select("id, name, price").eq("organization_id", orgId).eq("is_active", true).order("name").limit(500),
  ]);
  return [
    ...(products ?? []).map((p) => ({ ref: `p:${p.id}`, name: p.name, price: Number(opts.useCost ? p.cost : p.price), group: "Produtos" as const, unit: p.unit })),
    ...(services ?? []).map((s) => ({ ref: `s:${s.id}`, name: s.name, price: Number(s.price), group: "Serviços" as const })),
  ];
}
