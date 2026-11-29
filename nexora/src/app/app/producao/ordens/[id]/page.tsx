import Link from "next/link";
import { notFound } from "next/navigation";
import { Ban, CheckCircle2, Pencil, Play } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { productionAction } from "@/lib/actions/business";
import { STATUS } from "@/lib/resources/registry";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ActionButton } from "@/components/business/document-view";
import { ConfirmButton } from "@/components/resource/delete-button";
import { Kpi } from "@/components/app/kpi";
import { date, docNumber, money, number } from "@/lib/utils/format";

export default async function ProductionOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireModule("production", "production.read");
  const supabase = await createClient();
  const { data: po } = await supabase.from("production_orders").select("*, products(name, unit), warehouses(name)").eq("id", id).eq("organization_id", ctx.org.id).maybeSingle();
  if (!po) notFound();
  const [{ data: bom }, { data: levels }] = await Promise.all([
    supabase.from("bill_of_materials").select("id, quantity, component:products!bill_of_materials_organization_id_component_id_fkey(id, name, unit, cost)").eq("product_id", po.product_id).eq("organization_id", ctx.org.id),
    supabase.from("stock_levels").select("product_id, quantity").eq("organization_id", ctx.org.id).eq("warehouse_id", po.warehouse_id),
  ]);
  const rows = (bom ?? []).map((b) => {
    const need = Number(b.quantity) * Number(po.quantity);
    const avail = Number(levels?.find((l) => l.product_id === b.component?.id)?.quantity ?? 0);
    return { id: b.id, name: b.component?.name ?? "", unit: b.component?.unit ?? "", need, avail, cost: need * Number(b.component?.cost ?? 0) };
  });
  const estimated = rows.reduce((a, r) => a + r.cost, 0);
  const missing = rows.filter((r) => r.avail < r.need).length;
  const canWrite = ctx.permissions.has("production.write");
  const open = ["planned", "in_progress"].includes(po.status);

  return (
    <div className="space-y-5">
      <PageHeader
        title={<span className="flex items-center gap-3">OP {docNumber("OP", po.number)}<Badge tone={STATUS.production[po.status][1]} dot>{STATUS.production[po.status][0]}</Badge></span>}
        description={`${number(po.quantity)} ${po.products?.unit} de ${po.products?.name} · ${po.warehouses?.name}`}
        breadcrumbs={[{ label: "Ordens de produção", href: "/app/producao/ordens" }, { label: docNumber("OP", po.number) }]}
        actions={canWrite && open ? (
          <>
            <Button asChild variant="outline" size="sm"><Link href={`/app/producao/ordens/${id}/editar`}><Pencil /> Editar</Link></Button>
            {po.status === "planned" && <ActionButton action={productionAction} id={id} op="start" label="Iniciar" icon={<Play />} />}
            <ConfirmButton action={productionAction} hidden={{ id, op: "complete" }} label="Concluir produção" icon={<CheckCircle2 />} triggerVariant="primary" variant="primary"
              title="Concluir ordem de produção?" description="Consome as matérias-primas, dá entrada no produto acabado e apura o custo real." confirmLabel="Concluir" />
            <ConfirmButton action={productionAction} hidden={{ id, op: "cancel" }} label="Cancelar" icon={<Ban />} title="Cancelar ordem?" confirmLabel="Cancelar ordem" />
          </>
        ) : undefined}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label={po.status === "done" ? "Custo real" : "Custo estimado"} value={money(po.status === "done" ? po.total_cost : estimated)} />
        <Kpi label="Custo unitário" value={money((po.status === "done" ? Number(po.total_cost) : estimated) / Number(po.quantity))} />
        <Kpi label="Prazo" value={date(po.due_on)} tone={missing && open ? "warning" : undefined} hint={open ? (missing ? `${missing} insumo(s) insuficiente(s)` : "insumos disponíveis") : undefined} />
      </div>
      <Card>
        <CardHeader title="Necessidade de materiais" description="Calculada pela ficha técnica × quantidade" action={<Button asChild variant="ghost" size="sm"><Link href="/app/producao/fichas">Fichas técnicas</Link></Button>} />
        {rows.length === 0 ? <EmptyState title="Produto sem ficha técnica" description="Cadastre os componentes em Produção › Fichas técnicas." className="py-10" /> : (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Componente</TH><TH className="text-right">Necessário</TH><TH className="text-right">Disponível</TH><TH className="text-right">Custo</TH><TH>Status</TH></TR></THead>
            <TBody>
              {rows.map((r) => (
                <TR key={r.id}>
                  <TD className="font-medium">{r.name}</TD>
                  <TD className="text-right tabular">{number(r.need)} {r.unit}</TD>
                  <TD className="text-right tabular text-muted">{number(r.avail)} {r.unit}</TD>
                  <TD className="text-right tabular">{money(r.cost)}</TD>
                  <TD>{!open ? <Badge>—</Badge> : r.avail >= r.need ? <Badge tone="green" dot>OK</Badge> : <Badge tone="yellow" dot>Faltam {number(r.need - r.avail)}</Badge>}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
