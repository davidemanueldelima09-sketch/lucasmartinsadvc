import Link from "next/link";
import { AlertTriangle, ArrowRight, Boxes, CalendarClock, CircleDollarSign, ListChecks, ShoppingBag, Zap } from "lucide-react";
import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Kpi } from "@/components/app/kpi";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { STATUS } from "@/lib/resources/registry";
import { date, daysSince, delta, docNumber, money } from "@/lib/utils/format";
import { getNiche, nicheForModules, stepText, vocabFor } from "@/lib/niches";
import { Icon } from "@/components/app/icon";
import { todayISO } from "@/lib/utils/dates";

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
  const today = todayISO();
  // Nicho em consulta separada: se a coluna ainda não existir, o painel segue no modo genérico.
  const { data: nicheRow } = await supabase.from("organizations").select("niche").eq("id", ctx.org.id).maybeSingle();
  const rawNiche = getNiche((nicheRow as { niche?: string | null } | null)?.niche);
  // Só o que os módulos da empresa liberam (ex.: padaria no Pro não vê "Nova produção" nem "fichas técnicas")
  const niche = rawNiche && nicheForModules(rawNiche, has);
  const vocab = vocabFor(niche?.slug);
  const showAgenda = !!niche?.focus.includes("agenda") && has("services") && can("services.read");

  const [{ data: summaryRaw }, { data: flow }, { data: orders }, { data: overdue }, { data: low }, { data: tasks }, { data: agenda }] = await Promise.all([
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
    showAgenda
      ? supabase.from("appointments").select("id, starts_at, status, customers(name), services(name), employees(name)").eq("organization_id", ctx.org.id).gte("starts_at", new Date().toISOString()).neq("status", "canceled").order("starts_at").limit(6)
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
          {niche && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-medium text-muted">
              <Icon name={niche.icon} className="size-3.5" /> Painel para {niche.name.toLowerCase()}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {niche ? (
            niche.actions.filter((a) => has(a.module) && can(a.perm)).map((a, i) => (
              <Button key={a.href + a.label} asChild variant={i === 0 ? "primary" : "outline"}><Link href={a.href}>{i === 0 ? <Zap /> : null}{a.label}</Link></Button>
            ))
          ) : (
            <>
              {has("sales") && can("sales.write") && <Button asChild variant="outline"><Link href="/app/vendas/pedidos/novo"><ShoppingBag /> Novo pedido</Link></Button>}
              {has("finance") && can("finance.write") && <Button asChild><Link href="/app/financeiro/lancamentos/novo"><CircleDollarSign /> Novo lançamento</Link></Button>}
            </>
          )}
        </div>
      </div>

      {isEmpty && (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-4 site-sky p-6 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="text-[15px] font-semibold">{niche ? `Seu ${niche.business} está pronto. Comece por aqui:` : "Seu ambiente está pronto. Comece pelos primeiros cadastros."}</p>
              {niche ? (
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-navy/80">
                  {niche.firstSteps.map(stepText).map((step) => <li key={step}>{step}</li>)}
                </ol>
              ) : (
                <p className="mt-1 text-[13px] text-navy/70">Os indicadores do painel aparecem assim que houver vendas e lançamentos.</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {has("crm") && <Button asChild size="sm" variant="primary"><Link href="/app/crm/clientes/novo">Cadastrar {vocab.customer.toLowerCase()}</Link></Button>}
              {has("sales") && <Button asChild size="sm" className="bg-white text-navy hover:bg-white/80"><Link href="/app/vendas/produtos/novo">Cadastrar produto</Link></Button>}
              <Button asChild size="sm" className="bg-white text-navy hover:bg-white/80"><Link href="/app/configuracoes/usuarios">Convidar equipe</Link></Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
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
            <Kpi label={vocab.customers} value={String(s.customers_total ?? 0)} hint={`+${s.new_customers_month ?? 0} este mês`} />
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
          <Kpi label="Vendas no mês" value={money(s.sales_month)} delta={delta(s.sales_month, s.sales_prev_month)} hint={`${s.orders_month ?? 0} pedido${s.orders_month === 1 ? "" : "s"}`} href="/app/vendas/pedidos" />
          <Kpi label="Funil em aberto" value={money(s.pipeline_value)} tone="ai" hint="oportunidades ativas" href="/app/crm/funil" />
          <Kpi label="Estoque abaixo do mínimo" value={String(s.low_stock ?? 0)} tone={s.low_stock ? "warning" : undefined} hint={s.low_stock ? "itens para repor" : "tudo abastecido"} href="/app/estoque?baixo=1" />
        </div>
      </div>

      {showAgenda && (
        <Card>
          <CardHeader title="Próximos na agenda" description={vocab.appointments} action={<Button asChild variant="ghost" size="sm"><Link href="/app/servicos/agenda">Abrir agenda <ArrowRight /></Link></Button>} />
          {agenda?.length ? (
            <ul className="grid divide-y divide-border border-t border-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
              {agenda.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <CalendarClock className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{a.customers?.name ?? vocab.customer}</p>
                    <p className="truncate text-[12px] text-muted">
                      {new Date(a.starts_at).toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}
                      {a.services?.name ? ` · ${a.services.name}` : ""}{a.employees?.name ? ` · ${a.employees.name}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={<CalendarClock />} title="Agenda livre" description="Os próximos horários marcados aparecem aqui." className="py-8" />}
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title={`${vocab.orders} recentes`} action={<Button asChild variant="ghost" size="sm"><Link href="/app/vendas/pedidos">Ver todos</Link></Button>} />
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
          ) : <EmptyState icon={<ShoppingBag />} title={`Nenhum registro em ${vocab.orders.toLowerCase()} ainda`} className="py-10" />}
        </Card>

        <Card>
          <CardHeader title="Recebimentos vencidos" description={`${vocab.customers} com pagamento em atraso`} />
          {overdue?.length ? (
            <ul className="divide-y divide-border border-t border-border">
              {overdue.map((e) => {
                const days = daysSince(e.due_on);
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

    </div>
  );
}
