import Link from "next/link";
import { Boxes, Plus, Search } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { sanitizeSearch } from "@/lib/resources/data";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Kpi } from "@/components/app/kpi";
import { TransferDialog } from "@/components/business/transfer-dialog";
import { money, number } from "@/lib/utils/format";

export const metadata = { title: "Estoque" };

export default async function StockPage({ searchParams }: { searchParams: Promise<{ q?: string; baixo?: string }> }) {
  const ctx = await requireModule("inventory", "inventory.read");
  const sp = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("product_stock").select("product_id, name, sku, unit, quantity, min_stock, cost, price, is_low").eq("organization_id", ctx.org.id);
  const term = sanitizeSearch(sp.q ?? "");
  if (term) q = q.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
  if (sp.baixo) q = q.eq("is_low", true);
  const [{ data: rows }, { data: levels }, { data: warehouses }] = await Promise.all([
    q.order("name").limit(500),
    supabase.from("stock_levels").select("product_id, warehouse_id, quantity").eq("organization_id", ctx.org.id),
    supabase.from("warehouses").select("id, name").eq("organization_id", ctx.org.id).order("is_default", { ascending: false }),
  ]);
  const all = rows ?? [];
  const valuation = all.reduce((a, r) => a + Math.max(0, Number(r.quantity)) * Number(r.cost), 0);
  const potential = all.reduce((a, r) => a + Math.max(0, Number(r.quantity)) * Number(r.price), 0);
  const low = all.filter((r) => r.is_low).length;
  const byWh = (pid: string, wid: string) => Number(levels?.find((l) => l.product_id === pid && l.warehouse_id === wid)?.quantity ?? 0);
  const canWrite = ctx.permissions.has("inventory.write");
  const multi = (warehouses ?? []).length > 1;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Estoque"
        description="Saldo em tempo real calculado a partir das movimentações."
        actions={canWrite ? (
          <>
            <TransferDialog products={all.map((r) => ({ id: r.product_id!, name: r.name! }))} warehouses={warehouses ?? []} />
            <Button asChild variant="outline"><Link href="/app/estoque/inventarios/novo">Novo inventário</Link></Button>
            <Button asChild><Link href="/app/estoque/movimentacoes/novo"><Plus /> Movimentar</Link></Button>
          </>
        ) : undefined}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Valor em estoque (custo)" value={money(valuation)} />
        <Kpi label="Potencial de venda" value={money(potential)} hint={valuation ? `margem bruta ${Math.round(((potential - valuation) / (potential || 1)) * 100)}%` : undefined} />
        <Kpi label="Itens abaixo do mínimo" value={String(low)} tone={low ? "warning" : undefined} href="/app/estoque?baixo=1" />
      </div>
      <Card>
        <form className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row" role="search">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input name="q" defaultValue={sp.q} placeholder="Buscar produto ou SKU…" className="pl-9" aria-label="Buscar" />
          </div>
          <label className="flex items-center gap-2 rounded-md border border-border px-3 text-[13px]"><input type="checkbox" name="baixo" value="1" defaultChecked={Boolean(sp.baixo)} className="accent-[var(--nx-pink)]" />Somente abaixo do mínimo</label>
          <Button type="submit" variant="outline">Filtrar</Button>
        </form>
        {all.length === 0 ? (
          <EmptyState icon={<Boxes />} title="Nenhum produto com controle de estoque" description="Cadastre produtos em Vendas › Produtos e registre entradas." action={<Button asChild size="sm"><Link href="/app/vendas/produtos/novo">Cadastrar produto</Link></Button>} />
        ) : (
          <Table>
            <THead>
              <TR className="hover:bg-transparent">
                <TH>Produto</TH><TH>SKU</TH>
                {multi && (warehouses ?? []).map((w) => <TH key={w.id} className="text-right">{w.name}</TH>)}
                <TH className="text-right">Saldo</TH><TH className="text-right">Mínimo</TH><TH className="text-right">Valor (custo)</TH><TH>Situação</TH>
              </TR>
            </THead>
            <TBody>
              {all.map((r) => (
                <TR key={r.product_id}>
                  <TD className="font-medium"><Link href={`/app/vendas/produtos/${r.product_id}`} className="hover:underline">{r.name}</Link></TD>
                  <TD className="font-mono text-xs text-muted">{r.sku ?? "—"}</TD>
                  {multi && (warehouses ?? []).map((w) => <TD key={w.id} className="text-right tabular text-muted">{number(byWh(r.product_id!, w.id))}</TD>)}
                  <TD className="text-right font-medium tabular">{number(r.quantity)} <span className="text-muted">{r.unit}</span></TD>
                  <TD className="text-right tabular text-muted">{number(r.min_stock)}</TD>
                  <TD className="text-right tabular">{money(Math.max(0, Number(r.quantity)) * Number(r.cost))}</TD>
                  <TD>{Number(r.quantity) <= 0 ? <Badge tone="red" dot>Sem estoque</Badge> : r.is_low ? <Badge tone="yellow" dot>Repor</Badge> : <Badge tone="green" dot>OK</Badge>}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
