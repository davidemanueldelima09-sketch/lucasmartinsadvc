"use client";

import { useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { quickCreateCustomer } from "@/lib/actions/customers";
import type { Option } from "@/lib/resources/types";

/**
 * Campo "Cliente" com cadastro rápido: quem ainda não tem clientes (ex.: nichos sem CRM)
 * cadastra ali mesmo, sem sair do pedido, e o novo cliente já vem selecionado.
 */
export function CustomerSelect({
  id, name, defaultValue, options, required, invalid, term = "cliente",
}: { id: string; name: string; defaultValue: string; options: Option[]; required?: boolean; invalid?: boolean; /** termo do nicho em minúsculas ("paciente") */ term?: string }) {
  const [opts, setOpts] = useState(options);
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () => {
    setError(null);
    start(async () => {
      const r = await quickCreateCustomer({ name: newName, phone });
      if (!r.ok) {
        setError(r.errors?.name ?? r.errors?.phone ?? r.message);
        return;
      }
      setOpts((o) => [...o, { value: r.id, label: r.name }].sort((a, b) => a.label.localeCompare(b.label, "pt-BR")));
      setValue(r.id);
      setNewName("");
      setPhone("");
      setOpen(false);
    });
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Select id={id} name={name} value={value} onChange={(e) => setValue(e.target.value)} required={required} aria-invalid={invalid || undefined} className="sm:flex-1">
        <option value="">{opts.length ? "Selecione…" : `Nenhum ${term} ainda — use “Novo ${term}”`}</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
      <Button type="button" variant="outline" onClick={() => setOpen(true)} className="shrink-0">
        <UserPlus className="size-4" /> Novo {term}
      </Button>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(null); }}>
        <DialogContent title={`Novo ${term}`} description="Só o nome já basta. Use “Consumidor final” para vendas no balcão." size="sm">
          {/* div em vez de form: este diálogo fica dentro do formulário do pedido */}
          <div
            className="space-y-4"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }}
          >
            <Field label="Nome" htmlFor="quick-customer-name" required error={error ?? undefined}>
              <Input id="quick-customer-name" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={160} autoFocus autoComplete="off" placeholder="Ex.: Maria Souza" />
            </Field>
            <Button type="button" variant="link" onClick={() => setNewName("Consumidor final")}>Usar “Consumidor final”</Button>
            <Field label="Telefone / WhatsApp" htmlFor="quick-customer-phone">
              <Input id="quick-customer-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} autoComplete="off" />
            </Field>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="button" onClick={save} loading={pending}>Cadastrar e selecionar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
