"use client";

import { ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { transferStock } from "@/lib/actions/business";

type Opt = { id: string; name: string };

export function TransferDialog({ products, warehouses }: { products: Opt[]; warehouses: Opt[] }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={warehouses.length < 2}><ArrowLeftRight /> Transferir</Button>
      </DialogTrigger>
      <DialogContent title="Transferência entre depósitos" description="Gera uma saída na origem e uma entrada no destino.">
        <form action={transferStock} className="grid gap-4 sm:grid-cols-2">
          <Field label="Produto" htmlFor="t-p" className="sm:col-span-2">
            <Select id="t-p" name="product_id" required defaultValue="">
              <option value="" disabled>Selecione…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <Field label="Origem" htmlFor="t-f">
            <Select id="t-f" name="from" required defaultValue="">
              <option value="" disabled>Selecione…</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </Field>
          <Field label="Destino" htmlFor="t-t">
            <Select id="t-t" name="to" required defaultValue="">
              <option value="" disabled>Selecione…</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </Field>
          <Field label="Quantidade" htmlFor="t-q"><Input id="t-q" name="quantity" inputMode="decimal" required /></Field>
          <Field label="Observação" htmlFor="t-n"><Input id="t-n" name="notes" maxLength={200} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose>
            <Button type="submit">Transferir</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
