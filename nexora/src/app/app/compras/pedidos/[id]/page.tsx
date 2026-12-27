import { notFound } from "next/navigation";
import { Ban, Check, PackageCheck, ShoppingCart } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { loadCatalog } from "@/lib/catalog";
import { canQuickCreateProduct } from "@/lib/products/quick-create";
import { purchaseAction } from "@/lib/actions/business";
import { STATUS } from "@/lib/resources/registry";
import { DocumentView, ActionButton } from "@/components/business/document-view";
import { ConfirmButton } from "@/components/resource/delete-button";
import { date, docNumber } from "@/lib/utils/format";

export default async function PurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireModule("purchasing", "purchasing.read");
  const supabase = await createClient();
  const { data: po } = await supabase
    .from("purchase_orders")
    .select("*, suppliers(name, payment_terms), warehouses(name), purchase_order_items(id, quantity, unit_cost, total, products(name))")
    .eq("id", id).eq("organization_id", ctx.org.id).maybeSingle();
  if (!po) notFound();
  const canWrite = ctx.permissions.has("purchasing.write");
  const open = !["received", "canceled"].includes(po.status);
  const editable = canWrite && open;
  const catalog = editable ? await loadCatalog(ctx.org.id, { services: false, useCost: true }) : [];

  return (
    <DocumentView
      kind="purchase"
      id={id}
      title={`Compra ${docNumber("CMP", po.number)}`}
      breadcrumbs={[{ label: "Pedidos de compra", href: "/app/compras/pedidos" }, { label: docNumber("CMP", po.number) }]}
      status={STATUS.purchase[po.status]}
      editHref={editable ? `/app/compras/pedidos/${id}/editar` : undefined}
      actions={editable ? (
        <>
          {po.status === "requested" && <ActionButton action={purchaseAction} id={id} op="approved" label="Aprovar" icon={<Check />} />}
          {po.status === "approved" && <ActionButton action={purchaseAction} id={id} op="ordered" label="Pedido enviado" icon={<ShoppingCart />} />}
          {po.purchase_order_items.length > 0 && (
            <ConfirmButton action={purchaseAction} hidden={{ id, op: "receive" }} label="Receber mercadoria" icon={<PackageCheck />} triggerVariant="primary" variant="primary"
              title="Confirmar recebimento?" description="Os itens entram no estoque, o custo dos produtos é atualizado e uma conta a pagar é criada." confirmLabel="Confirmar recebimento" />
          )}
          <ConfirmButton action={purchaseAction} hidden={{ id, op: "canceled" }} label="Cancelar" icon={<Ban />} title="Cancelar pedido de compra?" confirmLabel="Cancelar compra" />
        </>
      ) : undefined}
      items={po.purchase_order_items.map((i) => ({ id: i.id, description: i.products?.name ?? "Produto", quantity: Number(i.quantity), unit: Number(i.unit_cost), total: Number(i.total) }))}
      totals={[{ label: "Total", value: Number(po.total), strong: true }]}
      editable={editable}
      catalog={catalog}
      canCreateProduct={canQuickCreateProduct(ctx.permissions)}
      meta={[
        { label: "Fornecedor", value: <span className="font-medium">{po.suppliers?.name}</span> },
        { label: "Condição", value: po.suppliers?.payment_terms ?? "—" },
        { label: "Depósito de entrada", value: po.warehouses?.name ?? "Padrão" },
        { label: "Previsão", value: date(po.expected_on) },
        { label: "Recebido em", value: date(po.received_on) },
      ]}
    />
  );
}
