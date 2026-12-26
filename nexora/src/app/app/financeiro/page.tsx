import Link from "next/link";
import { Plus } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Kpi } from "@/components/app/kpi";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { SettleDialog } from "@/components/business/settle-dialog";
import { date, isoDateOffset, money } from "@/lib/utils/format";
import { todayISO } from "@/lib/utils/dates";

export const metadata = { title: "Financeiro" };

export default async function FinancePage() {
  const ctx = await requireModule("finance", "finance.read");
  const supabase = await createClient();
  const today = todayISO();
  const in30 = isoDateOffset(30);
  const [{ data: s }, { data: flow }, { data: upcoming }, { data: accounts }] = await Promise.all([
    supabase.rpc("dashboard_summary", { p_org: ctx.org.id }),
    supabase.rpc("monthly_cashflow", { p_org: ctx.org.id, p_months: 12 }),
    supabase.from("financial_entries").select("id, type, description, amount, due_on, customers(name), suppliers(name)").eq("organization_id", ctx.org.id).eq("status", "pending").lte("due_on", in30).order("due_on").limit(40),
    supabase.from("financial_accounts").select("id, name").eq("organization_id", ctx.org.id).eq("is_active", true).order("name"),
  ]);
  const sum = (s ?? {}) as Record<string, number>;
  const canWrite = ctx.permissions.has("finance.write");
  const list = (type: "income" | "expense") => (upcoming ?? []).filter((e) => e.type === type);

  const column = (type: "income" | "expense", title: string) => (
    <Card>
      <CardHeader title={title} description="Vencidos e próximos 30 dias" />
      {list(type).length ? (
        <ul className="divide-y divide-border border-t border-border">
          {list(type).map((e) => {
            const late = e.due_on < today;
            return (
              <li key={e.id} className="flex items-center gap-3 px-5 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{e.description}</p>
                  <p className="text-[12px] text-muted">{e.customers?.name ?? e.suppliers?.name ?? "—"} · {late ? <span className="font-medium text-primary-ink">venceu {date(e.due_on)}</span> : `vence ${date(e.due_on)}`}</p>
                </div>
                <span className="text-[13px] font-medium tabular">{money(e.amount)}</span>
                {canWrite && <SettleDialog id={e.id} label={e.description} amount={Number(e.amount)} type={e.type} accounts={accounts ?? []} returnTo="/app/financeiro" />}
              </li>
            );
          })}
        </ul>
      ) : <EmptyState title="Nada pendente no período" className="py-10" />}
    </Card>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financeiro"
        description="Fluxo de caixa, contas a pagar e a receber."
        actions={
          <>
            <Button asChild variant="outline"><Link href="/app/financeiro/dre">DRE gerencial</Link></Button>
            {canWrite && <Button asChild><Link href="/app/financeiro/lancamentos/novo"><Plus /> Novo lançamento</Link></Button>}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Saldo em caixa" value={money(sum.cash_balance)} href="/app/financeiro/contas" />
        <Kpi label="Resultado do mês" value={money((sum.revenue_month ?? 0) - (sum.expense_month ?? 0))} hint={`${money(sum.revenue_month)} receitas`} />
        <Kpi label="A receber" value={money(sum.receivable_open)} tone={sum.receivable_overdue ? "danger" : undefined} hint={sum.receivable_overdue ? `${money(sum.receivable_overdue)} vencido` : "nada vencido"} href="/app/financeiro/lancamentos?type=income&status=pending" />
        <Kpi label="A pagar" value={money(sum.payable_open)} tone={sum.payable_overdue ? "warning" : undefined} hint={sum.payable_overdue ? `${money(sum.payable_overdue)} vencido` : "em dia"} href="/app/financeiro/lancamentos?type=expense&status=pending" />
      </div>
      <Card>
        <CardHeader title="Fluxo de caixa realizado" description="Últimos 12 meses" action={<Badge>Regime de caixa</Badge>} />
        <CardBody><CashflowChart data={(flow ?? []).map((r) => ({ month: r.month, income: Number(r.income), expense: Number(r.expense) }))} /></CardBody>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        {column("income", "A receber")}
        {column("expense", "A pagar")}
      </div>
    </div>
  );
}
