"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger, DialogClose } from "@/components/ui/dialog";

export function ConfirmButton({
  action, hidden, label = "Excluir", title = "Excluir registro?", description = "Esta ação não pode ser desfeita. O histórico permanece na auditoria.",
  confirmLabel = "Excluir definitivamente", variant = "danger", icon = <Trash2 />, triggerVariant = "outline",
}: {
  action: (fd: FormData) => void | Promise<void>;
  hidden: Record<string, string>;
  label?: string;
  title?: string;
  description?: string;
  confirmLabel?: string;
  variant?: "danger" | "primary" | "ai" | "inverse";
  icon?: React.ReactNode;
  triggerVariant?: "outline" | "ghost" | "primary" | "danger" | "inverse" | "subtle" | "ai";
}) {
  const [pending, setPending] = useState(false);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size="sm">{icon}{label}</Button>
      </DialogTrigger>
      <DialogContent title={title} description={description} size="sm">
        <form action={async (fd) => { setPending(true); await action(fd); setPending(false); }} className="flex justify-end gap-2 pt-1">
          {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose>
          <Button type="submit" variant={variant} loading={pending}>{confirmLabel}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
