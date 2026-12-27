import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightLeft, Check, Send, X } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { loadCatalog } from "@/lib/catalog";
import { canQuickCreateProduct } from "@/lib/products/quick-create";
import { quoteAction } from "@/lib/actions/business";
import { STATUS } from "@/lib/resources/registry";
import { DocumentView, ActionButton } from "@/components/business/document-view";
import { date, docNumber } from "@/lib/utils/format";
import { todayISO } from "@/lib/utils/dates";

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireModule("sales", "sales.read");
  const supabase = await createClient();
  const { data: q } = await supabase
    .from("quotes")
    .select("*, customers(id, name, email), quote_items(id, description, quantity, unit_price, total)")
    .eq("id", id).eq("organization_id", ctx.org.id).maybeSingle();
  if (!q) notFound();
  const canWrite = ctx.permissions.has("sales.write");
  const editable = canWrite && ["draft", "sent"].includes(q.status);
  const catalog = editable ? await loadCatalog(ctx.org.id) : [];
  const expired = q.valid_until && q.valid_until < todayISO() && !["converted", "rejected"].includes(q.status);

  return (
    <DocumentView
      kind="quote"
      id={id}
      title={`Orçamento ${docNumber("ORC", q.number)}`}
      breadcrumbs={[{ label: "Orçamentos", href: "/app/vendas/orcamentos" }, { label: docNumber("ORC", q.number) }]}
      status={expired ? STATUS.quote.expired : STATUS.quote[q.status]}
      editHref={editable ? `/app/vendas/orcamentos/${id}/editar` : undefined}
      actions={canWrite && !["converted", "rejected"].includes(q.status) ? (
        <>
          {q.status === "draft" && <ActionButton action={quoteAction} id={id} op="sent" label="Marcar como enviado" icon={<Send />} />}
          {["draft", "sent"].includes(q.status) && <ActionButton action={quoteAction} id={id} op="approved" label="Aprovado" icon={<Check />} />}
          {["draft", "sent", "approved"].includes(q.status) && <ActionButton action={quoteAction} id={id} op="rejected" label="Recusado" variant="ghost" icon={<X />} />}
          {q.quote_items.length > 0 && <ActionButton action={quoteAction} id={id} op="convert" label="Converter em pedido" variant="primary" icon={<ArrowRightLeft />} />}
        </>
      ) : undefined}
      items={q.quote_items.map((i) => ({ id: i.id, description: i.description, quantity: Number(i.quantity), unit: Number(i.unit_price), total: Number(i.total) }))}
      totals={[{ label: "Subtotal", value: Number(q.subtotal) }, { label: "Desconto", value: -Number(q.discount) }, { label: "Total", value: Number(q.total), strong: true }]}
      editable={editable}
      catalog={catalog}
      canCreateProduct={canQuickCreateProduct(ctx.permissions)}
      meta={[
        { label: "Cliente", value: <Link href={`/app/crm/clientes/${q.customers?.id}`} className="font-medium hover:underline">{q.customers?.name}</Link> },
        { label: "E-mail do cliente", value: q.customers?.email ?? "—" },
        { label: "Criado em", value: date(q.created_at) },
        { label: "Válido até", value: date(q.valid_until) },
        ...(q.notes ? [{ label: "Condições", value: <span className="whitespace-pre-line text-muted">{q.notes}</span> }] : []),
      ]}
    />
  );
}
