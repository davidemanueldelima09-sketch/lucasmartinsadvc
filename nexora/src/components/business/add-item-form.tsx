"use client";

import { useRef } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { addDocumentItem } from "@/lib/actions/business";

export type CatalogItem = { ref: string; name: string; price: number; group: "Produtos" | "Serviços"; unit?: string };

export function AddItemForm({ kind, doc, catalog }: { kind: "order" | "quote" | "purchase"; doc: string; catalog: CatalogItem[] }) {
  const priceRef = useRef<HTMLInputElement>(null);
  const groups = (["Produtos", "Serviços"] as const).map((g) => [g, catalog.filter((c) => c.group === g)] as const).filter(([, l]) => l.length);
  return (
    <form action={addDocumentItem} className="grid gap-2 border-t border-border bg-surface-2/50 p-3 sm:grid-cols-[1fr_110px_140px_auto]">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="doc" value={doc} />
      <Select
        name="ref"
        required
        aria-label="Item"
        defaultValue=""
        onChange={(e) => {
          const item = catalog.find((c) => c.ref === e.target.value);
          if (item && priceRef.current) priceRef.current.value = item.price.toFixed(2);
        }}
      >
        <option value="" disabled>{catalog.length ? "Adicionar produto ou serviço…" : "Cadastre produtos para adicionar itens"}</option>
        {groups.map(([g, list]) => (
          <optgroup key={g} label={g}>
            {list.map((c) => <option key={c.ref} value={c.ref}>{c.name}</option>)}
          </optgroup>
        ))}
      </Select>
      <Input name="quantity" inputMode="decimal" defaultValue="1" aria-label="Quantidade" className="tabular" />
      <Input ref={priceRef} name="unit_price" inputMode="decimal" placeholder={kind === "purchase" ? "Custo unit." : "Preço unit."} aria-label="Valor unitário" className="tabular" />
      <Button type="submit" variant="inverse"><Plus /> Adicionar</Button>
    </form>
  );
}
