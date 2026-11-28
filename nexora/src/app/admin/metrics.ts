import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type SaasMetrics = {
  mrr: number; arr: number; active: number; trialing: number; pastDue: number; pending: number;
  churn30: number; canceled30: number; overdueAmount: number; aiTokensMonth: number; aiMessagesMonth: number;
  orgsTotal: number; usersTotal: number; newOrgsByMonth: { month: string; count: number }[];
};

/** Normaliza preço para receita mensal recorrente (anual / 12). */
export function monthlyValue(price: number, cycle: string) {
  return cycle === "yearly" ? price / 12 : price;
}

export async function saasMetrics(): Promise<SaasMetrics> {
  const db = createAdminClient();
  const since30 = new Date(Date.now() - 30 * 86400000).toISOString();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const sixMonths = new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1);

  const [{ data: subs }, { data: overdue }, { data: ai }, { count: orgsTotal }, { count: usersTotal }, { data: orgs }] = await Promise.all([
    db.from("subscriptions").select("status, cycle, price, canceled_at"),
    db.from("payment_transactions").select("value").eq("status", "overdue"),
    db.from("ai_usage").select("input_tokens, output_tokens").gte("created_at", monthStart),
    db.from("organizations").select("id", { count: "exact", head: true }),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("organizations").select("created_at").gte("created_at", sixMonths.toISOString()),
  ]);
  const s = subs ?? [];
  const paying = s.filter((x) => x.status === "active" || x.status === "past_due");
  const mrr = paying.reduce((a, x) => a + monthlyValue(Number(x.price), x.cycle), 0);
  const canceled30 = s.filter((x) => x.status === "canceled" && x.canceled_at && x.canceled_at >= since30).length;
  const base = paying.length + canceled30;

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(sixMonths.getFullYear(), sixMonths.getMonth() + i, 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") };
  });
  const counts = new Map<string, number>();
  (orgs ?? []).forEach((o) => counts.set(o.created_at.slice(0, 7), (counts.get(o.created_at.slice(0, 7)) ?? 0) + 1));

  return {
    mrr, arr: mrr * 12,
    active: s.filter((x) => x.status === "active").length,
    trialing: s.filter((x) => x.status === "trialing").length,
    pastDue: s.filter((x) => x.status === "past_due").length,
    pending: s.filter((x) => x.status === "pending").length,
    canceled30, churn30: base ? canceled30 / base : 0,
    overdueAmount: (overdue ?? []).reduce((a, x) => a + Number(x.value), 0),
    aiTokensMonth: (ai ?? []).reduce((a, x) => a + x.input_tokens + x.output_tokens, 0),
    aiMessagesMonth: (ai ?? []).length,
    orgsTotal: orgsTotal ?? 0, usersTotal: usersTotal ?? 0,
    newOrgsByMonth: months.map((m) => ({ month: m.label, count: counts.get(m.key) ?? 0 })),
  };
}
