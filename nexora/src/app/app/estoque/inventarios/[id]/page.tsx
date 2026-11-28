import { notFound } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { applyInventory, inventoryItem } from "@/lib/actions/business";
import { STATUS } from "@/lib/resources/registry";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ConfirmButton } from "@/components/resource/delete-button";
import { dateTime, number } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export default async function InventoryCountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireModule("inventory", "inventory.read");
  const supabase = await createClient();
  const { data: ic } = await supabase.from("inventory_counts").select("*, warehouses(name)").eq("id", id).eq("organization_id", ctx.org.id).maybeSingle();
  if (!ic) notFound();
  const [{ data: items }, { data: products }, { data: levels }] = await Promise.all([
    supabase.from("inventory_count_items").select("id, product_id, counted_quantity, products(name, unit)").eq("inventory_count_id", id).eq("organization_id", ctx.org.id),
    supabase.from("products").select("id, name").eq("organization_id", ctx.org.id).eq("track_stock", true).eq("is_active", true).order("name"),
    supabase.from("stock_levels").select("product_id, quantity").eq("organization_id", ctx.org.id).eq("warehouse_id", ic.warehouse_id),
  ]);
  const open = ic.status === "open" && ctx.permissions.has("inventory.write");
  const system = (pid: string) => Number(levels?.find((l) => l.product_id === pid)?.quantity ?? 0);

  return (
    <div>
      <PageHeader
        title={<span className="flex items-center gap-3">Inventário · {ic.warehouses?.name}<Badge tone={STATUS.inventory[ic.status][1]} dot>{STATUS.inventory[ic.status][0]}</Badge></span>}
        description={`Aberto em ${dateTime(ic.created_at)}${ic.applied_at ? ` · aplicado em ${dateTime(ic.applied_at)}` : ""}`}
        breadcrumbs={[{ label: "Inventários", href: "/app/estoque/inventarios" }, { label: "Contagem" }]}
        actions={open && (items ?? []).length > 0 ? (
          <ConfirmButton action={applyInventory} hidden={{ count: id }} label="Aplicar ajustes" icon={<CheckCheck />} triggerVariant="primary" variant="primary"
            title="Aplicar inventário?" description="As diferenças entre o contado e o sistema viram movimentações de ajuste. Não é possível desfazer." confirmLabel="Aplicar ajustes" />
        ) : undefined}
      />
      <Card>
        <CardHeader title="Itens contados" description="Informe a quantidade física encontrada. Recontagens substituem o valor anterior." />
        {open && (
          <form action={inventoryItem} className="grid gap-2 border-y border-border bg-surface-2/50 p-3 sm:grid-cols-[1fr_160px_auto]">
            <input type="hidden" name="count" value={id} />
            <Select name="product_id" required defaultValue="" aria-label="Produto">
              <option value="" disabled>Produto…</option>
              {(products ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Input name="counted_quantity" inputMode="decimal" placeholder="Qtd. contada" required aria-label="Quantidade contada" />
            <Button type="submit" variant="inverse">Registrar contagem</Button>
          </form>
        )}
        {(items ?? []).length === 0 ? <EmptyState title="Nenhum item contado ainda" className="py-10" /> : (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Produto</TH><TH className="text-right">Sistema</TH><TH className="text-right">Contado</TH><TH className="text-right">Diferença</TH></TR></THead>
            <TBody>
              {(items ?? []).map((i) => {
                const diff = Number(i.counted_quantity) - system(i.product_id);
                return (
                  <TR key={i.id}>
                    <TD className="font-medium">{i.products?.name}</TD>
                    <TD className="text-right tabular text-muted">{ic.status === "open" ? number(system(i.product_id)) : "—"}</TD>
                    <TD className="text-right tabular">{number(i.counted_quantity)} {i.products?.unit}</TD>
                    <TD className={cn("text-right font-medium tabular", ic.status === "open" && diff < 0 && "text-danger", ic.status === "open" && diff > 0 && "text-success")}>
                      {ic.status === "open" ? `${diff > 0 ? "+" : ""}${number(diff)}` : "aplicado"}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
