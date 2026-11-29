/**
 * Consultas dos relatórios. Recebe o cliente do usuário (RLS) e SEMPRE
 * filtra organization_id. Sem "server-only" para permitir testes.
 */
import type { ReportTable } from "./table";
import { monthLabel, monthsBetween } from "./table";
import type { ReportType } from "./params";

export type Db = { from: (t: string) => any; rpc: (fn: string, a: Record<string, unknown>) => any };
type Range = { from: string; to: string };
const n = (v: unknown) => Number(v ?? 0);
const r2 = (v: number) => Math.round(v * 100) / 100;

export async function salesReport(db: Db, org: string, { from, to }: Range) {
  const [orders, products, customers] = await Promise.all([
    db.from("orders").select("number, issued_on, status, total, customers(name)").eq("organization_id", org).in("status", ["confirmed", "fulfilled"]).gte("issued_on", from).lte("issued_on", to).order("issued_on", { ascending: false }).limit(5000),
    db.rpc("top_products", { p_org: org, p_from: from, p_to: to, p_limit: 10 }),
    db.rpc("top_customers", { p_org: org, p_from: from, p_to: to, p_limit: 10 }),
  ]);
  const list = (orders.data ?? []) as { number: number; issued_on: string; status: string; total: number; customers: { name: string } | null }[];
  const byMonth = new Map(monthsBetween(from, to).map((m) => [m, { month: m, label: monthLabel(m), value: 0, count: 0 }]));
  for (const o of list) {
    const b = byMonth.get(o.issued_on.slice(0, 7));
    if (b) { b.value = r2(b.value + n(o.total)); b.count++; }
  }
  const total = r2(list.reduce((s, o) => s + n(o.total), 0));
  return {
    kpis: { total, count: list.length, ticket: list.length ? r2(total / list.length) : 0 },
    series: [...byMonth.values()],
    orders: list,
    topProducts: ((products.data ?? []) as { name: string; quantity: number; revenue: number; margin: number }[]).map((p) => ({ name: p.name, quantity: n(p.quantity), revenue: n(p.revenue), margin: n(p.margin) })),
    topCustomers: ((customers.data ?? []) as { name: string; orders: number; revenue: number }[]).map((c) => ({ name: c.name, orders: n(c.orders), revenue: n(c.revenue) })),
  };
}

export const DRE_ORDER: [string, string, 1 | -1][] = [
  ["gross_revenue", "Receita bruta", 1],
  ["deductions", "(-) Deduções", -1],
  ["cogs", "(-) Custos (CMV/CSP)", -1],
  ["operating_expense", "(-) Despesas operacionais", -1],
  ["administrative_expense", "(-) Despesas administrativas", -1],
  ["financial_result", "(+/-) Resultado financeiro", 1],
  ["taxes", "(-) Impostos sobre o lucro", -1],
  ["other", "(+/-) Outros", 1],
];

export async function financeReport(db: Db, org: string, { from, to }: Range) {
  const { data } = await db
    .from("financial_entries")
    .select("type, amount, paid_on, financial_categories(name, dre_group)")
    .eq("organization_id", org)
    .eq("status", "paid")
    .gte("paid_on", from)
    .lte("paid_on", to)
    .limit(20000);
  const rows = (data ?? []) as { type: "income" | "expense"; amount: number; paid_on: string; financial_categories: { name: string; dre_group: string } | null }[];
  const byMonth = new Map(monthsBetween(from, to).map((m) => [m, { month: m, label: monthLabel(m), income: 0, expense: 0 }]));
  const groups = new Map<string, number>();
  for (const e of rows) {
    const b = byMonth.get(e.paid_on.slice(0, 7));
    if (b) { if (e.type === "income") b.income = r2(b.income + n(e.amount)); else b.expense = r2(b.expense + n(e.amount)); }
    const g = e.financial_categories?.dre_group ?? (e.type === "income" ? "gross_revenue" : "other");
    groups.set(g, r2((groups.get(g) ?? 0) + (e.type === "income" ? n(e.amount) : -n(e.amount))));
  }
  const income = r2(rows.filter((e) => e.type === "income").reduce((s, e) => s + n(e.amount), 0));
  const expense = r2(rows.filter((e) => e.type === "expense").reduce((s, e) => s + n(e.amount), 0));
  const dre = DRE_ORDER.map(([key, label]) => ({ key, label, value: groups.get(key) ?? 0 }));
  return { kpis: { income, expense, result: r2(income - expense), margin: income ? r2(((income - expense) / income) * 100) : 0 }, series: [...byMonth.values()], dre };
}

export async function stockReport(db: Db, org: string) {
  const { data } = await db.from("product_stock").select("name, sku, unit, quantity, cost, price, min_stock, is_low").eq("organization_id", org).order("name").limit(5000);
  const items = ((data ?? []) as { name: string; sku: string | null; unit: string; quantity: number; cost: number; price: number; min_stock: number; is_low: boolean }[]).map((p) => ({
    ...p, quantity: n(p.quantity), cost: n(p.cost), price: n(p.price), min_stock: n(p.min_stock), value: r2(Math.max(0, n(p.quantity)) * n(p.cost)),
  }));
  return {
    kpis: { skus: items.length, value: r2(items.reduce((s, i) => s + i.value, 0)), low: items.filter((i) => i.is_low).length, potential: r2(items.reduce((s, i) => s + Math.max(0, i.quantity) * i.price, 0)) },
    items,
    low: items.filter((i) => i.is_low),
    topValue: [...items].sort((a, b) => b.value - a.value).slice(0, 10),
  };
}

export async function customersReport(db: Db, org: string, { from, to }: Range) {
  const [created, top] = await Promise.all([
    db.from("customers").select("created_at, status").eq("organization_id", org).gte("created_at", `${from}T00:00:00`).lte("created_at", `${to}T23:59:59`).limit(20000),
    db.rpc("top_customers", { p_org: org, p_from: from, p_to: to, p_limit: 15 }),
  ]);
  const byMonth = new Map(monthsBetween(from, to).map((m) => [m, { month: m, label: monthLabel(m), value: 0 }]));
  const list = (created.data ?? []) as { created_at: string; status: string }[];
  for (const c of list) { const b = byMonth.get(c.created_at.slice(0, 7)); if (b) b.value++; }
  return {
    kpis: { newCustomers: list.length, leads: list.filter((c) => c.status === "lead").length },
    series: [...byMonth.values()],
    top: ((top.data ?? []) as { name: string; orders: number; revenue: number }[]).map((c) => ({ name: c.name, orders: n(c.orders), revenue: n(c.revenue) })),
  };
}

/** Monta a tabela de exportação de cada tipo de relatório. */
export async function exportTable(db: Db, org: string, type: ReportType, range: Range): Promise<ReportTable> {
  switch (type) {
    case "vendas": {
      const s = await salesReport(db, org, range);
      return {
        title: "Vendas do período",
        columns: [{ key: "pedido", label: "Pedido" }, { key: "data", label: "Emissão", format: "date" }, { key: "cliente", label: "Cliente" }, { key: "status", label: "Status" }, { key: "total", label: "Total", format: "money" }],
        rows: s.orders.map((o) => ({ pedido: `PED-${String(o.number).padStart(5, "0")}`, data: o.issued_on, cliente: o.customers?.name ?? "—", status: o.status === "fulfilled" ? "Entregue" : "Confirmado", total: n(o.total) })),
        totals: { pedido: "Total", total: s.kpis.total },
      };
    }
    case "produtos": {
      const s = await salesReport(db, org, range);
      return {
        title: "Produtos mais vendidos",
        columns: [{ key: "name", label: "Produto" }, { key: "quantity", label: "Quantidade", format: "number" }, { key: "revenue", label: "Receita", format: "money" }, { key: "margin", label: "Margem", format: "money" }],
        rows: s.topProducts,
      };
    }
    case "clientes": {
      const s = await customersReport(db, org, range);
      return {
        title: "Clientes que mais compraram",
        columns: [{ key: "name", label: "Cliente" }, { key: "orders", label: "Pedidos", format: "number" }, { key: "revenue", label: "Receita", format: "money" }],
        rows: s.top,
      };
    }
    case "financeiro": {
      const s = await financeReport(db, org, range);
      return {
        title: "Fluxo de caixa mensal (liquidado)",
        columns: [{ key: "label", label: "Mês" }, { key: "income", label: "Receitas", format: "money" }, { key: "expense", label: "Despesas", format: "money" }, { key: "result", label: "Resultado", format: "money" }],
        rows: s.series.map((m) => ({ label: m.label, income: m.income, expense: m.expense, result: r2(m.income - m.expense) })),
        totals: { label: "Total", income: s.kpis.income, expense: s.kpis.expense, result: s.kpis.result },
      };
    }
    case "dre": {
      const s = await financeReport(db, org, range);
      return {
        title: "DRE gerencial (regime de caixa)",
        columns: [{ key: "label", label: "Grupo" }, { key: "value", label: "Valor", format: "money" }],
        rows: s.dre.map((d) => ({ label: d.label, value: d.value })),
        totals: { label: "Resultado líquido", value: s.kpis.result },
      };
    }
    case "estoque": {
      const s = await stockReport(db, org);
      return {
        title: "Posição de estoque",
        columns: [{ key: "name", label: "Produto" }, { key: "sku", label: "SKU" }, { key: "quantity", label: "Saldo", format: "number" }, { key: "unit", label: "Un." }, { key: "cost", label: "Custo unit.", format: "money" }, { key: "value", label: "Valor em estoque", format: "money" }],
        rows: s.items.map((i) => ({ name: i.name, sku: i.sku, quantity: i.quantity, unit: i.unit, cost: i.cost, value: i.value })),
        totals: { name: "Total", value: s.kpis.value },
      };
    }
  }
}
