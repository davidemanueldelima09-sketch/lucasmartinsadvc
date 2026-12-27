import Link from "next/link";
import { Pencil, X } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { removeDocumentItem } from "@/lib/actions/business";
import { money, number } from "@/lib/utils/format";
import { AddItemForm, type CatalogItem } from "./add-item-form";

export type DocItem = { id: string; description: string; quantity: number; unit: number; total: number };

export function DocumentView({
  kind, id, title, breadcrumbs, status, meta, items, totals, editable, catalog, canCreateProduct, actions, editHref, aside,
}: {
  kind: "order" | "quote" | "purchase";
  id: string;
  title: string;
  breadcrumbs: { label: string; href?: string }[];
  status: [string, BadgeTone];
  meta: { label: string; value: React.ReactNode }[];
  items: DocItem[];
  totals: { label: string; value: number; strong?: boolean }[];
  editable: boolean;
  catalog: CatalogItem[];
  canCreateProduct?: boolean;
  actions?: React.ReactNode;
  editHref?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div>
      <PageHeader
        title={<span className="flex items-center gap-3">{title}<Badge tone={status[1]} dot>{status[0]}</Badge></span>}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            {editHref && <Button asChild variant="outline" size="sm"><Link href={editHref}><Pencil /> Editar dados</Link></Button>}
            {actions}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="overflow-hidden">
          <CardHeader title="Itens" description={editable ? "Itens podem ser alterados enquanto o documento está aberto." : "Documento finalizado — itens bloqueados."} />
          {items.length === 0 ? (
            <EmptyState title="Nenhum item adicionado" description={!editable ? undefined : kind === "order" ? "Adicione ao menos um item abaixo para confirmar o pedido." : kind === "purchase" ? "Adicione produtos abaixo." : "Adicione produtos ou serviços abaixo."} className="border-t border-border py-10" />
          ) : (
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Descrição</TH><TH className="text-right">Qtd.</TH><TH className="text-right">Unitário</TH><TH className="text-right">Total</TH>
                  {editable && <TH className="w-10"><span className="sr-only">Ações</span></TH>}
                </TR>
              </THead>
              <TBody>
                {items.map((i) => (
                  <TR key={i.id}>
                    <TD className="font-medium">{i.description}</TD>
                    <TD className="text-right tabular">{number(i.quantity)}</TD>
                    <TD className="text-right tabular">{money(i.unit)}</TD>
                    <TD className="text-right font-medium tabular">{money(i.total)}</TD>
                    {editable && (
                      <TD>
                        <form action={removeDocumentItem}>
                          <input type="hidden" name="kind" value={kind} />
                          <input type="hidden" name="item" value={i.id} />
                          <input type="hidden" name="doc" value={id} />
                          <Button type="submit" variant="ghost" size="icon-sm" aria-label={`Remover ${i.description}`}><X /></Button>
                        </form>
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
          {editable && <AddItemForm kind={kind} doc={id} catalog={catalog} canCreateProduct={canCreateProduct} highlight={items.length === 0} />}
          <dl className="ml-auto w-full max-w-xs space-y-1.5 border-t border-border px-5 py-4 text-[13.5px]">
            {totals.map((t) => (
              <div key={t.label} className={`flex justify-between ${t.strong ? "border-t border-border pt-2 text-[15px] font-semibold" : "text-muted"}`}>
                <dt>{t.label}</dt><dd className="tabular text-foreground">{money(t.value)}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <dl className="space-y-3 text-[13px]">
              {meta.map((m) => (
                <div key={m.label}>
                  <dt className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">{m.label}</dt>
                  <dd className="mt-0.5">{m.value ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </Card>
          {aside}
        </div>
      </div>
    </div>
  );
}

export function ActionButton({ action, id, op, label, variant = "outline", icon, disabled }: { action: (fd: FormData) => Promise<void>; id: string; op: string; label: string; variant?: "outline" | "primary" | "danger" | "inverse" | "ghost"; icon?: React.ReactNode; disabled?: boolean }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <Button type="submit" size="sm" variant={variant} disabled={disabled}>{icon}{label}</Button>
    </form>
  );
}
