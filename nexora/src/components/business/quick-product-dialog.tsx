"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { quickCreateProduct } from "@/lib/actions/products";
import type { CatalogItem } from "./add-item-form";

/** Cadastro rápido de produto (nome + preço) sem sair do pedido. */
export function QuickProductDialog({
  open, onOpenChange, field, onCreated,
}: { open: boolean; onOpenChange: (open: boolean) => void; field: "price" | "cost"; onCreated: (item: CatalogItem) => void }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [errors, setErrors] = useState<{ name?: string; amount?: string; form?: string }>({});
  const [pending, start] = useTransition();

  const change = (v: boolean) => {
    if (!v) setErrors({});
    onOpenChange(v);
  };

  const save = () => {
    if (pending) return;
    setErrors({});
    start(async () => {
      const r = await quickCreateProduct({ name, amount, field });
      if (!r.ok) {
        setErrors(r.errors ?? { form: r.message });
        return;
      }
      setName("");
      setAmount("");
      change(false);
      onCreated({ ref: `p:${r.id}`, name: r.name, price: r.amount, group: "Produtos" });
    });
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent title="Novo produto" description="Nome e valor já bastam. Estoque, código e outros dados podem ser completados depois em Produtos." size="sm">
        <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
          <Field label="Nome" htmlFor="quick-product-name" required error={errors.name}>
            <Input id="quick-product-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={160} autoFocus autoComplete="off" aria-invalid={!!errors.name || undefined} />
          </Field>
          <Field label={field === "cost" ? "Custo unitário (R$)" : "Preço de venda (R$)"} htmlFor="quick-product-amount" required error={errors.amount}>
            <Input id="quick-product-amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" autoComplete="off" placeholder="0,00" className="tabular" aria-invalid={!!errors.amount || undefined} />
          </Field>
          {errors.form && <p className="text-xs text-danger" role="alert">{errors.form}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => change(false)}>Cancelar</Button>
            <Button type="submit" loading={pending}>Cadastrar e selecionar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
