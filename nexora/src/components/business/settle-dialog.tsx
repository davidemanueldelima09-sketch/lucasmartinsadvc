"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { settleEntry } from "@/lib/actions/business";
import { money } from "@/lib/utils/format";
import { todayISO } from "@/lib/utils/dates";

export function SettleDialog({ id, label, amount, type, accounts, returnTo }: { id: string; label: string; amount: number; type: string; accounts: { id: string; name: string }[]; returnTo: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><CheckCircle2 /> {type === "income" ? "Receber" : "Pagar"}</Button>
      </DialogTrigger>
      <DialogContent title={type === "income" ? "Registrar recebimento" : "Registrar pagamento"} description={`${label} · ${money(amount)}`} size="sm">
        <form action={async (fd) => { setPending(true); await settleEntry(fd); setPending(false); }} className="space-y-4">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="return_to" value={returnTo} />
          <Field label="Data" htmlFor={`d-${id}`}><Input id={`d-${id}`} type="date" name="paid_on" defaultValue={todayISO()} required /></Field>
          <Field label="Conta" htmlFor={`a-${id}`}>
            <Select id={`a-${id}`} name="account_id" defaultValue="">
              <option value="">Manter conta do lançamento</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose>
            <Button type="submit" loading={pending}>Confirmar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
