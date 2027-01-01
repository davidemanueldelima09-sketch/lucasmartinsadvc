import Link from "next/link";
import { notFound } from "next/navigation";
import { Ban, CheckCircle2, PackageCheck } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { loadCatalog } from "@/lib/catalog";
import { canQuickCreateProduct } from "@/lib/products/quick-create";
import { orderAction } from "@/lib/actions/business";
import { STATUS } from "@/lib/resources/registry";
import { DocumentView, ActionButton } from "@/components/business/document-view";
import { ConfirmButton } from "@/components/resource/delete-button";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { date, docNumber, money } from "@/lib/utils/format";

const PAY: Record<string, string> = { pix: "PIX", card: "Cartão", boleto: "Boleto", cash: "Dinheiro", transfer: "Transferência", other: "Outro" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireModule("sales", "sales.read");
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("orders")
    .select("*, customers(id, name), warehouses(name), order_items(id, description, quantity, unit_price, total), quotes(number)")
    .eq("id", id).eq("organization_id", ctx.org.id).maybeSingle();
  if (!o) notFound();
  const canWrite = ctx.permissions.has("sales.write");
  const editable = canWrite && o.status === "draft";
  const [catalog, { data: entries }] = await Promise.all([
    editable ? loadCatalog(ctx.org.id) : Promise.resolve([]),
    ctx.permissions.has("finance.read")
      ? supabase.from("financial_entries").select("id, status, amount, due_on").eq("order_id", id).eq("organization_id", ctx.org.id)
      : Promise.resolve({ data: null }),
  ]);

  return (
    <DocumentView
      kind="order"
      id={id}
      title={`Pedido ${docNumber("PED", o.number)}`}
      breadcrumbs={[{ label: "Pedidos", href: "/app/vendas/pedidos" }, { label: docNumber("PED", o.number) }]}
      status={STATUS.order[o.status]}
      editHref={editable ? `/app/vendas/pedidos/${id}/editar` : undefined}
      actions={canWrite ? (
        <>
          {o.status === "draft" && <ActionButton action={orderAction} id={id} op="confirm" label="Confirmar pedido" variant={o.order_items.length ? "primary" : "outline"} disabled={o.order_items.length === 0} icon={<CheckCircle2 />} />}
          {o.status === "confirmed" && <ActionButton action={orderAction} id={id} op="fulfill" label="Marcar como entregue" variant="inverse" icon={<PackageCheck />} />}
          {o.status !== "canceled" && (
            <ConfirmButton action={orderAction} hidden={{ id, op: "cancel" }} label="Cancelar" icon={<Ban />} title="Cancelar pedido?"
              description={o.status === "draft" ? "O rascunho será cancelado." : "O estoque será estornado e os recebimentos em aberto cancelados."} confirmLabel="Cancelar pedido" />
          )}
        </>
      ) : undefined}
      items={o.order_items.map((i) => ({ id: i.id, description: i.description, quantity: Number(i.quantity), unit: Number(i.unit_price), total: Number(i.total) }))}
      totals={[{ label: "Subtotal", value: Number(o.subtotal) }, { label: "Desconto", value: -Number(o.discount) }, { label: "Total", value: Number(o.total), strong: true }]}
      editable={editable}
      catalog={catalog}
      canCreateProduct={canQuickCreateProduct(ctx.permissions)}
      meta={[
        { label: "Cliente", value: <Link href={`/app/crm/clientes/${o.customers?.id}`} className="font-medium hover:underline">{o.customers?.name}</Link> },
        { label: "Emissão", value: date(o.issued_on) },
        { label: "Vencimento", value: date(o.due_on) },
        { label: "Pagamento", value: o.payment_method ? PAY[o.payment_method] : "—" },
        { label: "Depósito", value: o.warehouses?.name ?? "Padrão" },
        ...(o.quotes ? [{ label: "Origem", value: `Orçamento ${docNumber("ORC", o.quotes.number)}` }] : []),
        ...(o.notes ? [{ label: "Observações", value: <span className="whitespace-pre-line text-muted">{o.notes}</span> }] : []),
      ]}
      aside={entries && entries.length > 0 ? (
        <Card>
          <CardHeader title="Financeiro" description="Contas a receber geradas" />
          <ul className="divide-y divide-border border-t border-border text-[13px]">
            {entries.map((e) => (
              <li key={e.id} className="flex items-center justify-between px-5 py-2.5">
                <span className="text-muted">{date(e.due_on)}</span>
                <Badge tone={STATUS.entry[e.status][1]}>{STATUS.entry[e.status][0]}</Badge>
                <span className="tabular font-medium">{money(e.amount)}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : undefined}
    />
  );
}
