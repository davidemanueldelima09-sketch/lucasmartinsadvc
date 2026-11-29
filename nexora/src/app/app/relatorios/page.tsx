import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Kpi } from "@/components/app/kpi";
import { RouteTabs } from "@/components/ui/tabs";
import { ReportChart } from "@/components/reports/report-chart";
import { SimpleTable } from "@/components/reports/simple-table";
import { ReportFilters } from "@/components/reports/filters";
import { pageParams } from "@/components/reports/params";
import { customersReport, financeReport, salesReport, stockReport, type Db } from "@/components/reports/data";
import { formatCell } from "@/components/reports/table";
import { todayISO } from "@/lib/utils/dates";
import { money } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export const metadata = { title: "Relatórios" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireModule("reports", "reports.read");
  const raw = await searchParams;
  const sp = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const { tab, from, to, invalid } = pageParams(sp);
  const db = (await createClient()) as unknown as Db;
  const org = ctx.org.id;
  const range = { from, to };
  const can = (p: string) => ctx.permissions.has(p);

  const tabs = [
    { key: "vendas", label: "Vendas" },
    { key: "financeiro", label: "Financeiro" },
    { key: "estoque", label: "Estoque" },
    { key: "clientes", label: "Clientes" },
  ].map((t) => ({ ...t, href: `/app/relatorios?${new URLSearchParams({ tab: t.key, from, to })}` }));

  return (
    <div className="space-y-6">
      <PageHeader title="Relatórios" description={`Período: ${formatCell(from, "date")} a ${formatCell(to, "date")}`} />
      <RouteTabs items={tabs} active={tab} />
      <ReportFilters tab={tab} from={from} to={to} today={todayISO()} />
      {invalid && <p className="rounded-md bg-warning-soft px-3 py-2 text-[13px] text-warning-ink">Período inválido (máximo 366 dias). Mostrando os últimos 6 meses.</p>}

      {tab === "vendas" && (can("sales.read") ? <Sales db={db} org={org} range={range} /> : <NoAccess area="vendas" />)}
      {tab === "financeiro" && (can("finance.read") ? <Finance db={db} org={org} range={range} /> : <NoAccess area="financeiro" />)}
      {tab === "estoque" && (can("inventory.read") ? <Stock db={db} org={org} /> : <NoAccess area="estoque" />)}
      {tab === "clientes" && (can("crm.read") ? <Customers db={db} org={org} range={range} /> : <NoAccess area="clientes" />)}
    </div>
  );
}

type P = { db: Db; org: string; range: { from: string; to: string } };

function NoAccess({ area }: { area: string }) {
  return <Card><CardBody className="py-12 text-center text-[13.5px] text-muted">Seu perfil não tem acesso aos dados de {area}. Peça a um administrador.</CardBody></Card>;
}

async function Sales({ db, org, range }: P) {
  const s = await salesReport(db, org, range);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Total vendido" value={money(s.kpis.total)} hint="pedidos confirmados e entregues" />
        <Kpi label="Pedidos" value={String(s.kpis.count)} />
        <Kpi label="Ticket médio" value={money(s.kpis.ticket)} />
      </div>
      <Card>
        <CardHeader title="Vendas por mês" description="Soma dos pedidos confirmados por data de emissão" />
        <CardBody><ReportChart data={s.series} series={[{ key: "value", label: "Vendas" }]} ariaLabel="Vendas por mês no período" emptyText="Nenhum pedido confirmado no período." /></CardBody>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader title="Produtos mais vendidos" description="Por receita, com margem bruta" />
          <SimpleTable table={{ columns: [{ key: "name", label: "Produto" }, { key: "quantity", label: "Qtd.", format: "number" }, { key: "revenue", label: "Receita", format: "money" }, { key: "margin", label: "Margem", format: "money" }], rows: s.topProducts }} />
        </Card>
        <Card>
          <CardHeader title="Clientes que mais compraram" />
          <SimpleTable table={{ columns: [{ key: "name", label: "Cliente" }, { key: "orders", label: "Pedidos", format: "number" }, { key: "revenue", label: "Receita", format: "money" }], rows: s.topCustomers }} />
        </Card>
      </div>
    </>
  );
}

async function Finance({ db, org, range }: P) {
  const f = await financeReport(db, org, range);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Receitas liquidadas" value={money(f.kpis.income)} />
        <Kpi label="Despesas pagas" value={money(f.kpis.expense)} />
        <Kpi label="Resultado" value={money(f.kpis.result)} tone={f.kpis.result < 0 ? "danger" : undefined} />
        <Kpi label="Margem líquida" value={`${f.kpis.margin.toLocaleString("pt-BR")}%`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <Card className="xl:col-span-2">
          <CardHeader title="Fluxo de caixa mensal" description="Receitas e despesas liquidadas (regime de caixa)" />
          <CardBody><ReportChart data={f.series} series={[{ key: "income", label: "Receitas" }, { key: "expense", label: "Despesas" }]} ariaLabel="Receitas e despesas por mês no período" emptyText="Nenhum lançamento liquidado no período." /></CardBody>
        </Card>
        <Card>
          <CardHeader
            title="DRE resumido"
            action={<Link href="/app/financeiro/dre" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary-ink hover:underline">DRE completo <ArrowRight className="size-3.5" /></Link>}
          />
          <ul className="divide-y divide-border border-t border-border">
            {f.dre.filter((d) => d.value !== 0 || d.key === "gross_revenue").map((d) => (
              <li key={d.key} className="flex items-center justify-between px-5 py-2.5 text-[13px]">
                <span className="text-muted">{d.label}</span>
                <span className={cn("tabular", d.value < 0 && "text-danger")}>{money(d.value)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between bg-surface-2/60 px-5 py-3 text-[13.5px] font-semibold">
              <span>Resultado líquido</span>
              <span className={cn("tabular", f.kpis.result < 0 ? "text-danger" : "text-success")}>{money(f.kpis.result)}</span>
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}

async function Stock({ db, org }: { db: Db; org: string }) {
  const s = await stockReport(db, org);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Valor em estoque (custo)" value={money(s.kpis.value)} />
        <Kpi label="Valor potencial de venda" value={money(s.kpis.potential)} />
        <Kpi label="Produtos ativos" value={String(s.kpis.skus)} />
        <Kpi label="Abaixo do mínimo" value={String(s.kpis.low)} tone={s.kpis.low ? "warning" : undefined} hint={s.kpis.low ? "itens para repor" : "tudo abastecido"} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader title="Maior valor imobilizado" description="Saldo × custo unitário" />
          <SimpleTable table={{ columns: [{ key: "name", label: "Produto" }, { key: "quantity", label: "Saldo", format: "number" }, { key: "cost", label: "Custo", format: "money" }, { key: "value", label: "Valor", format: "money" }], rows: s.topValue.map((p) => ({ name: p.name, quantity: p.quantity, cost: p.cost, value: p.value })) }} empty="Nenhum produto cadastrado." />
        </Card>
        <Card>
          <CardHeader title="Reposição necessária" description="Saldo igual ou abaixo do mínimo" />
          {s.low.length ? (
            <ul className="divide-y divide-border border-t border-border">
              {s.low.map((p) => (
                <li key={p.name + p.sku} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                  <span className="truncate font-medium">{p.name}</span>
                  <Badge tone="yellow">{p.quantity.toLocaleString("pt-BR")} / mín. {p.min_stock.toLocaleString("pt-BR")} {p.unit}</Badge>
                </li>
              ))}
            </ul>
          ) : <p className="px-5 py-10 text-center text-[13px] text-muted">Nenhum item abaixo do mínimo.</p>}
        </Card>
      </div>
    </>
  );
}

async function Customers({ db, org, range }: P) {
  const c = await customersReport(db, org, range);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Kpi label="Novos cadastros no período" value={String(c.kpis.newCustomers)} />
        <Kpi label="Novos leads" value={String(c.kpis.leads)} tone="ai" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader title="Novos clientes por mês" />
          <CardBody><ReportChart data={c.series} series={[{ key: "value", label: "Novos clientes" }]} format="number" ariaLabel="Novos clientes cadastrados por mês" emptyText="Nenhum cliente cadastrado no período." /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Ranking de clientes" description="Por receita em pedidos confirmados" />
          <SimpleTable table={{ columns: [{ key: "name", label: "Cliente" }, { key: "orders", label: "Pedidos", format: "number" }, { key: "revenue", label: "Receita", format: "money" }], rows: c.top }} />
        </Card>
      </div>
    </>
  );
}
