import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Kpi } from "@/components/app/kpi";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { number } from "@/lib/utils/format";

export const metadata = { title: "Consumo de IA" };

export default async function AiUsage() {
  await requireSuperadmin();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const db = createAdminClient();
  const [{ data }, { data: subs }] = await Promise.all([
    db.from("ai_usage").select("organization_id, model, input_tokens, output_tokens, tool_calls, organizations(name)").gte("created_at", monthStart).limit(50000),
    db.from("subscriptions").select("organization_id, plans(ai_messages_month)").in("status", ["trialing", "pending", "active", "past_due"]),
  ]);
  const limit = new Map((subs ?? []).map((s) => [s.organization_id, s.plans?.ai_messages_month ?? 0]));
  const agg = new Map<string, { name: string; msgs: number; inT: number; outT: number; tools: number; models: Set<string> }>();
  for (const r of data ?? []) {
    const a = agg.get(r.organization_id) ?? { name: r.organizations?.name ?? "—", msgs: 0, inT: 0, outT: 0, tools: 0, models: new Set<string>() };
    a.msgs++; a.inT += r.input_tokens; a.outT += r.output_tokens; a.tools += r.tool_calls; a.models.add(r.model);
    agg.set(r.organization_id, a);
  }
  const rows = [...agg.entries()].sort((a, b) => b[1].inT + b[1].outT - (a[1].inT + a[1].outT));
  const tot = rows.reduce((s, [, a]) => ({ msgs: s.msgs + a.msgs, tokens: s.tokens + a.inT + a.outT }), { msgs: 0, tokens: 0 });
  return (
    <div className="space-y-4">
      <PageHeader title="Consumo de IA" description="Mês corrente, por empresa, com limite do plano." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Respostas no mês" value={number(tot.msgs)} tone="ai" />
        <Kpi label="Tokens no mês" value={number(tot.tokens)} tone="ai" />
        <Kpi label="Empresas usando IA" value={number(rows.length)} />
      </div>
      <Card>
        {rows.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Empresa</TH><TH className="text-right">Respostas</TH><TH className="text-right">Limite</TH><TH className="text-right">Tokens entrada</TH><TH className="text-right">Tokens saída</TH><TH className="text-right">Ferramentas</TH><TH>Modelos</TH></TR></THead>
            <TBody>
              {rows.map(([id, a]) => {
                const lim = limit.get(id) ?? 0;
                return (
                  <TR key={id}>
                    <TD className="text-[13.5px] font-medium">{a.name}</TD>
                    <TD className={`text-right tabular text-[13px] ${lim && a.msgs >= lim ? "font-semibold text-primary-ink" : ""}`}>{number(a.msgs)}</TD>
                    <TD className="text-right tabular text-[13px] text-muted">{number(lim)}</TD>
                    <TD className="text-right tabular text-[13px]">{number(a.inT)}</TD>
                    <TD className="text-right tabular text-[13px]">{number(a.outT)}</TD>
                    <TD className="text-right tabular text-[13px]">{number(a.tools)}</TD>
                    <TD className="font-mono text-[11.5px] text-muted">{[...a.models].join(", ")}</TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhum uso de IA neste mês" />}
      </Card>
    </div>
  );
}
