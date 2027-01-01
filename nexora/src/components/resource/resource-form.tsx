"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { saveResource, type FormState } from "@/lib/resources/actions";
import type { FieldDef, Option } from "@/lib/resources/types";
import { cn } from "@/lib/utils/cn";
import { CustomerSelect } from "./customer-select";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const SPAN = { 2: "sm:col-span-2", 3: "sm:col-span-3", 4: "sm:col-span-4", 6: "sm:col-span-6" } as const;

function toInputValue(f: FieldDef, v: unknown): string {
  if (v === null || v === undefined) return f.defaultValue !== undefined && typeof f.defaultValue !== "boolean" ? String(f.defaultValue) : "";
  if (f.type === "datetime" && typeof v === "string") return localDateTime(v);
  if (f.type === "money" && typeof v === "number") return v.toFixed(2);
  return String(v);
}


/** ISO (ou "AAAA-MM-DDTHH:mm") → valor do campo datetime-local no fuso do navegador. Vazio/inválido → "". */
function localDateTime(v: string): string {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

/**
 * Data e hora: o usuário digita no horário dele; o formulário envia o instante exato (ISO com fuso),
 * para o servidor (que roda em UTC) não deslocar o horário em 3 horas.
 */
function DateTimeInput({ id, name, defaultValue, invalid, required }: { id: string; name: string; defaultValue: string; invalid?: boolean; required?: boolean }) {
  const toIso = (local: string) => {
    const d = local ? new Date(local) : null;
    return d && !Number.isNaN(d.getTime()) ? d.toISOString() : "";
  };
  const [iso, setIso] = useState(() => toIso(defaultValue));
  return (
    <>
      <Input id={id} type="datetime-local" defaultValue={defaultValue} aria-invalid={invalid || undefined} required={required} onChange={(e) => setIso(toIso(e.target.value))} />
      <input type="hidden" name={name} value={iso} />
    </>
  );
}

export function ResourceForm({
  resourceKey, fields, record, relationOptions, cancelHref, submitLabel, quickCustomer, customerTerm,
}: {
  resourceKey: string;
  fields: FieldDef[];
  record?: Record<string, unknown> | null;
  relationOptions: Record<string, Option[]>;
  cancelHref: string;
  submitLabel?: string;
  /** Mostra "Cadastrar cliente" ao lado do campo Cliente (pedido, orçamento, contrato, OS…) */
  quickCustomer?: boolean;
  /** Termo do nicho para "cliente", em minúsculas ("paciente") */
  customerTerm?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveResource, { ok: false });
  const isEdit = Boolean(record?.id);
  // Campos que controlam outros (showWhen): guarda a escolha atual para mostrar/esconder na hora
  const [watched, setWatched] = useState<Record<string, string>>({});
  // Na edição, "Mais dados" já vem aberto para não esconder o que está salvo
  const [moreOpen, setMoreOpen] = useState(isEdit);

  const usable = fields.filter((f) => !(isEdit && f.createOnly));
  const controllers = new Set(usable.flatMap((f) => (f.showWhen ? [f.showWhen.field] : [])));
  const valueOf = (f: FieldDef) => (state.values && f.name in state.values ? state.values[f.name] : record?.[f.name]);
  const visible = usable.filter((f) => {
    if (!f.showWhen || record?.[f.name]) return true;
    const by = usable.find((c) => c.name === f.showWhen!.field);
    return !by || (watched[by.name] ?? toInputValue(by, valueOf(by))) === f.showWhen.equals;
  });
  const main = visible.filter((f) => !f.more);
  const more = visible.filter((f) => f.more);
  const moreHasError = more.some((f) => state.errors?.[f.name]);

  const renderField = (f: FieldDef) => {
    const id = `f-${f.name}`;
    const err = state.errors?.[f.name];
    const value = valueOf(f);
    const common = { id, name: f.name, "aria-invalid": err ? true : undefined, required: f.required } as const;

    if (f.type === "boolean") {
      const checked = value === undefined || value === null ? Boolean(f.defaultValue) : Boolean(value);
      return (
        <label key={f.name} htmlFor={id} className={cn("flex items-center gap-2.5 self-end rounded-lg border border-border px-3 py-2.5 text-[13px]", SPAN[f.span ?? 6])}>
          <Checkbox id={id} name={f.name} defaultChecked={checked} />
          {f.label}
        </label>
      );
    }

    let control: React.ReactNode;
    switch (f.type) {
      case "textarea":
        control = <Textarea {...common} defaultValue={toInputValue(f, value)} maxLength={f.maxLength} placeholder={f.placeholder} />;
        break;
      case "select":
        control = (
          <Select {...common} defaultValue={toInputValue(f, value)} onChange={controllers.has(f.name) ? (e) => { const v = e.target.value; setWatched((w) => ({ ...w, [f.name]: v })); } : undefined}>
            {!f.required && <option value="">—</option>}
            {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        );
        break;
      case "uf":
        control = (
          <Select {...common} defaultValue={toInputValue(f, value)}>
            <option value="">—</option>
            {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
          </Select>
        );
        break;
      case "relation": {
        const opts = relationOptions[f.name] ?? [];
        if (quickCustomer && f.relation?.table === "customers") {
          control = <CustomerSelect id={id} name={f.name} defaultValue={toInputValue(f, value)} options={opts} required={f.required} invalid={Boolean(err)} term={customerTerm} />;
          break;
        }
        control = (
          <Select {...common} defaultValue={toInputValue(f, value)}>
            <option value="">{opts.length ? "Selecione…" : "Nenhum cadastro disponível"}</option>
            {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        );
        break;
      }
      case "money":
      case "number":
      case "integer":
        control = (
          <Input {...common} inputMode="decimal" defaultValue={toInputValue(f, value)} placeholder={f.type === "money" ? "0,00" : f.placeholder} className="tabular" />
        );
        break;
      case "date":
        control = <Input {...common} type="date" defaultValue={toInputValue(f, value)} />;
        break;
      case "datetime":
        control = <DateTimeInput id={id} name={f.name} defaultValue={toInputValue(f, value)} invalid={Boolean(err)} required={f.required} />;
        break;
      default:
        control = (
          <Input
            {...common}
            type={f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text"}
            defaultValue={toInputValue(f, value)}
            maxLength={f.maxLength ?? (f.type === "document" ? 18 : undefined)}
            placeholder={f.placeholder ?? (f.type === "document" ? "Somente números" : undefined)}
            autoComplete="off"
          />
        );
    }
    return (
      <Field key={f.name} label={f.label} htmlFor={id} error={err} hint={f.hint} required={f.required} className={SPAN[f.span ?? 6]}>
        {control}
      </Field>
    );
  };

  return (
    <form action={action} className="space-y-6" noValidate>
      <input type="hidden" name="_resource" value={resourceKey} />
      {isEdit && <input type="hidden" name="_id" value={String(record!.id)} />}

      {state.message && !state.ok && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger" role="alert">
          {state.message}
        </div>
      )}

      <div key={state.values ? JSON.stringify(state.values) : "initial"} className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-6">
        {main.map(renderField)}
        {more.length > 0 && (
          <details
            open={moreOpen || moreHasError}
            onToggle={(e) => setMoreOpen(e.currentTarget.open)}
            className="group rounded-lg border border-border sm:col-span-6"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-4 py-3 text-[13px] font-medium [&::-webkit-details-marker]:hidden">
              <span>Mais dados <span className="font-normal text-muted">(opcional)</span></span>
              <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-6 px-4 pb-4 pt-1">{more.map(renderField)}</div>
          </details>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border pt-5">
        <Button asChild variant="ghost"><Link href={cancelHref}>Cancelar</Link></Button>
        <Button type="submit" loading={pending}>{submitLabel ?? (isEdit ? "Salvar alterações" : "Cadastrar")}</Button>
      </div>
    </form>
  );
}
