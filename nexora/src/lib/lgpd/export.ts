import "server-only";
import type { ServerClient } from "@/lib/supabase/server";

/** Tabelas de tenant exportadas no pacote da empresa (todas com organization_id e RLS). */
export const ORG_EXPORT_TABLES: { table: string; columns?: string }[] = [
  { table: "organization_settings" },
  { table: "organization_members", columns: "user_id, role, status, created_at" },
  { table: "organization_modules" },
  { table: "invitations", columns: "id, email, role, expires_at, accepted_at, revoked_at, created_at" }, // sem o token
  { table: "customers" }, { table: "contacts" }, { table: "interactions" }, { table: "pipeline_stages" }, { table: "opportunities" },
  { table: "campaigns" }, { table: "suppliers" }, { table: "product_categories" }, { table: "products" }, { table: "services" },
  { table: "quotes" }, { table: "quote_items" }, { table: "orders" }, { table: "order_items" }, { table: "contracts" },
  { table: "financial_accounts" }, { table: "financial_categories" }, { table: "cost_centers" }, { table: "financial_entries" },
  { table: "warehouses" }, { table: "stock_movements" }, { table: "inventory_counts" }, { table: "inventory_count_items" },
  { table: "purchase_orders" }, { table: "purchase_order_items" }, { table: "bill_of_materials" }, { table: "production_orders" },
  { table: "departments" }, { table: "employees" }, { table: "goals" }, { table: "tasks" }, { table: "service_orders" }, { table: "appointments" },
  { table: "subscriptions" }, { table: "payment_transactions" }, { table: "invoices" }, { table: "notifications" }, { table: "audit_logs" },
];

export const MAX_ROWS_PER_TABLE = 50_000;
const PAGE = 1000;

/** Lê uma tabela inteira da organização em páginas, respeitando a RLS do usuário. */
export async function readAllRows(supabase: ServerClient, table: string, orgId: string, columns = "*") {
  const rows: unknown[] = [];
  let truncated = false;
  for (let from = 0; from < MAX_ROWS_PER_TABLE; from += PAGE) {
    const { data, error } = await supabase
      .from(table as "customers")
      .select(columns)
      .eq("organization_id", orgId)
      .range(from, from + PAGE - 1);
    if (error) return { rows, truncated, error: error.message };
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return { rows, truncated, error: null };
  }
  truncated = true;
  return { rows, truncated, error: null };
}

export function exportFilename(prefix: string, slug: string) {
  const safe = slug.replace(/[^a-z0-9-]/gi, "").slice(0, 40) || "dados";
  return `${prefix}-${safe}-${new Date().toISOString().slice(0, 10)}.json`;
}
