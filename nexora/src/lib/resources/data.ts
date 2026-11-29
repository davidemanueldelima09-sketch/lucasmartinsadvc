import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { OrgContext } from "@/lib/auth/context";
import { ALLOWED_RELATION_TABLES } from "./registry";
import type { FieldDef, Option, ResourceDef } from "./types";

export const PAGE_SIZE = 25;

/** Remove caracteres com significado na sintaxe de filtros do PostgREST. */
export function sanitizeSearch(q: string) {
  return q.replace(/[,()"'\\%*:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export type ListParams = { q?: string; page?: string; [filter: string]: string | undefined };

export async function listResource(def: ResourceDef, ctx: OrgContext, params: ListParams) {
  const supabase = await createClient();
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;

  let query = supabase
    .from(def.table as "customers")
    .select(def.select, { count: "exact" })
    .eq("organization_id", ctx.org.id);

  const q = sanitizeSearch(params.q ?? "");
  if (q && def.searchColumns.length) {
    query = query.or(def.searchColumns.map((c) => `${c}.ilike.%${q}%`).join(","));
  }
  for (const f of def.filters ?? []) {
    const v = params[f.key];
    if (v && f.options.some((o) => o.value === v)) query = query.eq(f.key, v);
  }
  query = query.order(def.orderBy.column, { ascending: def.orderBy.ascending, nullsFirst: false }).range(from, from + PAGE_SIZE - 1);

  const { data, count, error } = await query;
  return {
    rows: (data ?? []) as unknown as Record<string, unknown>[],
    count: count ?? 0,
    page,
    pages: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)),
    error,
  };
}

export async function getRecord(def: ResourceDef, ctx: OrgContext, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from(def.table as "customers")
    .select("*")
    .eq("id", id)
    .eq("organization_id", ctx.org.id)
    .maybeSingle();
  return (data as Record<string, unknown> | null) ?? null;
}

/** Carrega opções das relações (respeitando RLS) para os selects do formulário. */
export async function relationOptions(fields: FieldDef[], ctx: OrgContext): Promise<Record<string, Option[]>> {
  const supabase = await createClient();
  const rel = fields.filter((f) => f.type === "relation" && f.relation && ALLOWED_RELATION_TABLES.has(f.relation.table));
  const entries = await Promise.all(
    rel.map(async (f) => {
      const { table, label, filter } = f.relation!;
      let q = supabase.from(table as "customers").select(`id, ${label}`).eq("organization_id", ctx.org.id);
      for (const [k, v] of Object.entries(filter ?? {})) q = q.eq(k, v as string);
      const { data } = await q.order(label, { ascending: true }).limit(500);
      const opts = ((data ?? []) as unknown as Record<string, string>[]).map((r) => ({ value: r.id, label: String(r[label]) }));
      return [f.name, opts] as const;
    }),
  );
  return Object.fromEntries(entries);
}

export function getPath(row: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, k) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[k] : undefined), row);
}
