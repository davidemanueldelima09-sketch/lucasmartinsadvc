"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PackagePlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { addDocumentItem } from "@/lib/actions/business";
import { QuickProductDialog } from "./quick-product-dialog";

export type CatalogItem = { ref: string; name: string; price: number; group: "Produtos" | "Serviços"; unit?: string };

export function AddItemForm({
  kind, doc, catalog, canCreateProduct, highlight,
}: {
  kind: "order" | "quote" | "purchase";
  doc: string;
  catalog: CatalogItem[];
  /** Mostra "Novo produto" ao lado do seletor. */
  canCreateProduct?: boolean;
  /** Documento ainda sem itens: o próximo passo é adicionar, então o botão ganha destaque. */
  highlight?: boolean;
}) {
  const selectRef = useRef<HTMLSelectElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  // Recém-cadastrados aqui; saem da lista local quando o catálogo do servidor já os traz
  const [created, setCreated] = useState<CatalogItem[]>([]);
  const items = [...catalog, ...created.filter((c) => !catalog.some((i) => i.ref === c.ref))];
  const empty = items.length === 0;
  const groups = (["Produtos", "Serviços"] as const).map((g) => [g, items.filter((c) => c.group === g)] as const).filter(([, l]) => l.length);

  const onCreated = (item: CatalogItem) => {
    // A opção precisa existir no DOM antes de ser selecionada
    flushSync(() => setCreated((c) => [...c, item]));
    if (selectRef.current) selectRef.current.value = item.ref;
    if (priceRef.current) priceRef.current.value = item.price.toFixed(2);
  };

  const placeholder = !empty
    ? kind === "purchase" ? "Adicionar produto…" : "Adicionar produto ou serviço…"
    : canCreateProduct ? "Nenhum produto ainda — use “Novo produto”" : "Nenhum produto cadastrado ainda";

  return (
    <>
      <form action={addDocumentItem} className="grid grid-cols-2 gap-3 border-t border-border bg-surface-2/50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="doc" value={doc} />
        <Field label="Item" htmlFor="item-ref" className="col-span-full">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="min-w-0 sm:flex-1">
              <Select
                ref={selectRef}
                id="item-ref"
                name="ref"
                required
                defaultValue=""
                onChange={(e) => {
                  const item = items.find((c) => c.ref === e.target.value);
                  if (item && priceRef.current) priceRef.current.value = item.price.toFixed(2);
                }}
              >
                <option value="" disabled>{placeholder}</option>
                {groups.map(([g, list]) => (
                  <optgroup key={g} label={g}>
                    {list.map((c) => <option key={c.ref} value={c.ref}>{c.name}</option>)}
                  </optgroup>
                ))}
              </Select>
            </div>
            {canCreateProduct && (
              <Button type="button" variant={empty ? "primary" : "outline"} onClick={() => setOpen(true)} className="shrink-0">
                <PackagePlus /> Novo produto
              </Button>
            )}
          </div>
        </Field>
        <Field label="Quantidade" htmlFor="item-quantity">
          <Input id="item-quantity" name="quantity" inputMode="decimal" defaultValue="1" className="tabular" />
        </Field>
        <Field label={kind === "purchase" ? "Custo unitário" : "Preço unitário"} htmlFor="item-price">
          <Input id="item-price" ref={priceRef} name="unit_price" inputMode="decimal" placeholder="0,00" className="tabular" />
        </Field>
        <Button type="submit" variant={highlight && !empty ? "primary" : "inverse"} disabled={empty} className="col-span-full sm:col-span-1"><Plus /> Adicionar</Button>
      </form>
      {canCreateProduct && <QuickProductDialog open={open} onOpenChange={setOpen} field={kind === "purchase" ? "cost" : "price"} onCreated={onCreated} />}
    </>
  );
}
