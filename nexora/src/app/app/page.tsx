import Link from "next/link";
import { AlertTriangle, ArrowRight, Boxes, CircleDollarSign, ListChecks, ShoppingBag, Sparkles } from "lucide-react";
import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Kpi } from "@/components/app/kpi";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { STATUS } from "@/lib/resources/registry";
import { date, delta, docNumber, money } from "@/lib/utils/format";

export const metadata = { title: "Painel" };

type Summary = Record<string, number>;

function greeting() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export default async function Dashboard() {
  const ctx = await requireOrg();
  const supabase = await createClient();
  const can = (p: string) => ctx.permissions.has(p);
  const has = (m: string) => ctx.modules.has(m);
  const today = new Date().toISOString().slice(0, 10);

  const [{ data: summaryRaw }, { data: flow }, { data: orders }, { data: overdue }, { data: low }, { data: tasks }] = await Promise.all([
    supabase.rpc("dashboard_summary", { p_org: ctx.org.id }),
    can("finance.read") ? supabase.rpc("monthly_cashflow", { p_org: ctx.org.id, p_months: 12 }) : Promise.resolve({ data: null }),
    can("sales.read") && has("sales")
      ? supabase.from("orders").select("id, number, status, total, issued_on, customers(name)").eq("organization_id", ctx.org.id).order("created_at", { ascending: false }).limit(6)
      : Promise.resolve({ data: null }),
    can("finance.read") && has("finance")
      ? supabase.from("financial_entries").select("id, description, amount, due_on, customers(name)").eq("organization_id", ctx.org.id).eq("type", "income").eq("status", "pending").lt("due_on", today).order("due_on").limit(5)
      : Promise.resolve({ data: null }),
    can("inventory.read") && has("inventory")
      ? supabase.from("product_stock").select("product_id, name, quantity, min_stock, unit").eq("organization_id", ctx.org.id).eq("is_low", true).limit(5)
      : Promise.resolve({ data: null }),
    can("tasks.read") && has("tasks")
      ? supabase.from("tasks").select("id, title, due_on, priority").eq("organization_id", ctx.org.id).in("status", ["todo", "doing"]).order("due_on", { nullsFirst: false }).limit(5)
      : Promise.resolve({ data: null }),
  ]);
  const s = (summaryRaw ?? {}) as Summary;
  const firstName = ctx.profile.full_name.split(" ")[0];
  const isEmpty = !s.customers_total && !s.orders_month && !(flow ?? []).some((r) => Number(r.income) || Number(r.expense));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] text-muted">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" })}</p>
          <h1 className="mt-0.5 text-[24px] font-semibold tracking-[-0.03em]">{greeting()}{firstName ? `, ${firstName}` : ""}</h1>
        </div>
        <div className="flex gap-2">
          {has("sales") && can("sales.write") && <Button asChild variant="outline"><Link href="/app/vendas/pedidos/novo"><ShoppingBag /> Novo pedido</Link></Button>}
          {has("finance") && can("finance.write") && <Button asChild><Link href="/app/financeiro/lancamentos/novo"><CircleDollarSign /> Novo lançamento</Link></Button>}
        </div>
      </div>

      {isEmpty && (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-4 bg-[#0b0b0d] p-6 text-white sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="text-[15px] font-semibold">Seu ambiente está pronto. Comece pelos primeiros cadastros.</p>
              <p className="mt-1 text-[13px] text-white/60">Os indicadores do painel aparecem assim que houver vendas e lançamentos.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {has("crm") && <Button asChild size="sm" variant="primary"><Link href="/app/crm/clientes/novo">Cadastrar cliente</Link></Button>}
              {has("sales") && <Button asChild size="sm" className="bg-white/10 text-white hover:bg-white/15"><Link href="/app/vendas/produtos/novo">Cadastrar produto</Link></Button>}
              <Button asChild size="sm" className="bg-white/10 text-white hover:bg-white/15"><Link href="/app/configuracoes/usuarios">Convidar equipe</Link></Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {can("finance.read") ? (
          <>
            <Kpi label="Faturamento do mês" value={money(s.revenue_month)} delta={delta(s.revenue_month, s.revenue_prev_month)} hint="vs. mês anterior" href="/app/financeiro" />
            <Kpi label="Despesas do mês" value={money(s.expense_month)} delta={delta(s.expense_month, s.expense_prev_month)} invertDelta hint="vs. mês anterior" href="/app/financeiro/lancamentos?type=expense" />
            <Kpi label="A receber" value={money(s.receivable_open)} tone={s.receivable_overdue > 0 ? "danger" : undefined} hint={s.receivable_overdue > 0 ? `${money(s.receivable_overdue)} vencido` : "nada vencido"} href="/app/financeiro/lancamentos?type=income&status=pending" />
            <Kpi label="Saldo em caixa" value={money(s.cash_balance)} hint={`${money(s.payable_open)} a pagar`} href="/app/financeiro/contas" />
          </>
        ) : (
          <>
            <Kpi label="Vendas do mês" value={money(s.sales_month)} delta={delta(s.sales_month, s.sales_prev_month)} hint="vs. mês anterior" />
            <Kpi label="Pedidos do mês" value={String(s.orders_month ?? 0)} />
            <Kpi label="Clientes" value={String(s.customers_total ?? 0)} hint={`+${s.new_customers_month ?? 0} este mês`} />
            <Kpi label="Tarefas abertas" value={String(s.open_tasks ?? 0)} />
          </>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Receitas x despesas" description="Valores liquidados nos últimos 12 meses" action={can("reports.read") && has("reports") ? <Button asChild variant="ghost" size="sm"><Link href="/app/relatorios">Relatórios <ArrowRight /></Link></Button> : undefined} />
          <CardBody>
            {flow ? (
              <CashflowChart data={flow.map((r) => ({ month: r.month, income: Number(r.income), expense: Number(r.expense) }))} />
            ) : (
              <EmptyState title="Sem acesso ao financeiro" description="Peça a um administrador para liberar a permissão." />
            )}
          </CardBody>
        </Card>

        <div className="grid gap-3">
          <Kpi label="Vendas no mês" value={money(s.sales_month)} delta={delta(s.sales_month, s.sales_prev_month)} hint={`${s.orders_month ?? 0} pedidos`} href="/app/vendas/pedidos" />
          <Kpi label="Funil em aberto" value={money(s.pipeline_value)} tone="ai" hint="oportunidades ativas" href="/app/crm/funil" />
          <Kpi label="Estoque abaixo do mínimo" value={String(s.low_stock ?? 0)} tone={s.low_stock ? "warning" : undefined} hint={s.low_stock ? "itens para repor" : "tudo abastecido"} href="/app/estoque?baixo=1" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title="Últimos pedidos" action={<Button asChild variant="ghost" size="sm"><Link href="/app/vendas/pedidos">Ver todos</Link></Button>} />
          {orders?.length ? (
            <ul className="divide-y divide-border border-t border-border">
              {orders.map((o) => {
                const [label, tone] = STATUS.order[o.status] ?? [o.status, "neutral"];
                return (
                  <li key={o.id}>
                    <Link href={`/app/vendas/pedidos/${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2/60">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium">{o.customers?.name}</p>
                        <p className="text-[12px] text-muted"><span className="font-mono">{docNumber("PED", o.number)}</span> · {date(o.issued_on)}</p>
                      </div>
                      <Badge tone={tone} dot>{label}</Badge>
                      <span className="w-24 text-right text-[13.5px] font-medium tabular">{money(o.total)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState icon={<ShoppingBag />} title="Nenhum pedido ainda" className="py-10" />}
        </Card>

        <Card>
          <CardHeader title="Recebimentos vencidos" description="Clientes com pagamento em atraso" />
          {overdue?.length ? (
            <ul className="divide-y divide-border border-t border-border">
              {overdue.map((e) => {
                const days = Math.floor((Date.now() - new Date(`${e.due_on}T12:00:00`).getTime()) / 86400000);
                return (
                  <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                    <AlertTriangle className="size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium">{e.customers?.name ?? e.description}</p>
                      <p className="text-[12px] text-muted">{days} dia{days === 1 ? "" : "s"} em atraso · venceu {date(e.due_on)}</p>
                    </div>
                    <span className="text-[13.5px] font-medium tabular">{money(e.amount)}</span>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState icon={<CircleDollarSign />} title="Nenhum recebimento vencido" description="Ótimo sinal para o caixa." className="py-10" />}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Repor estoque" />
            {low?.length ? (
              <ul className="divide-y divide-border border-t border-border">
                {low.map((p) => (
                  <li key={p.product_id} className="flex items-center justify-between px-5 py-2.5 text-[13px]">
                    <span className="truncate">{p.name}</span>
                    <Badge tone="yellow">{Number(p.quantity)} / mín. {Number(p.min_stock)} {p.unit}</Badge>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={<Boxes />} title="Estoque em dia" className="py-8" />}
          </Card>
          <Card>
            <CardHeader title="Próximas tarefas" action={<Button asChild variant="ghost" size="sm"><Link href="/app/tarefas">Abrir</Link></Button>} />
            {tasks?.length ? (
              <ul className="divide-y divide-border border-t border-border">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <Link href={`/app/tarefas/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px] hover:bg-surface-2/60">
                      <span className="truncate">{t.title}</span>
                      <span className="shrink-0 text-[12px] text-muted">{t.due_on ? date(t.due_on) : "sem prazo"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={<ListChecks />} title="Sem tarefas pendentes" className="py-8" />}
          </Card>
        </div>
      </div>

      {has("ai") && can("ai.use") && (
        <Link href="/app/ia" className="group flex items-center gap-4 rounded-xl border border-ai/25 bg-ai-soft p-4 transition-colors hover:border-ai/50">
          <span className="grid size-10 place-items-center rounded-lg bg-ai text-white"><Sparkles className="size-5" /></span>
          <div className="flex-1">
            <p className="text-[14px] font-semibold text-ai-ink">Pergunte ao NEXORA AI</p>
            <p className="text-[13px] text-muted">“Quais clientes estão devendo?” · “Qual produto vendeu mais este mês?”</p>
          </div>
          <ArrowRight className="size-4 text-ai-ink transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
