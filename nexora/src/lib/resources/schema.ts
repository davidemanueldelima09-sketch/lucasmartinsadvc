import { z } from "zod";
import { isValidDocument, onlyDigits } from "@/lib/utils/document";
import type { FieldDef } from "./types";

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

/** Converte "1.234,56" ou "1234.56" em número. */
export function parseDecimal(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const s = v.trim().replace(/[R$\s]/g, "");
  if (!s) return null;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : v;
}

function fieldSchema(f: FieldDef): z.ZodTypeAny {
  let s: z.ZodTypeAny;
  switch (f.type) {
    case "email":
      s = z.string().trim().toLowerCase().email("E-mail inválido").max(160);
      break;
    case "tel":
      s = z.string().trim().max(30).regex(/^[\d\s()+-]{8,30}$/, "Telefone inválido");
      break;
    case "number":
    case "money": {
      let n = z.number({ error: "Número inválido" });
      n = n.min(f.min ?? 0, `Mínimo ${f.min ?? 0}`);
      if (f.max !== undefined) n = n.max(f.max);
      if (f.type === "money") n = n.max(9_999_999_999);
      return wrap(z.preprocess(parseDecimal, f.required ? n : n.nullable()), f, true);
    }
    case "integer": {
      let n = z.number({ error: "Número inválido" }).int("Use um número inteiro");
      if (f.min !== undefined) n = n.min(f.min, `Mínimo ${f.min}`);
      if (f.max !== undefined) n = n.max(f.max, `Máximo ${f.max}`);
      return wrap(z.preprocess(parseDecimal, f.required ? n : n.nullable()), f, true);
    }
    case "date":
      s = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");
      break;
    case "datetime":
      s = z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Data/hora inválida")
        // Sem fuso informado, vale o horário de Brasília (o servidor roda em UTC)
        .transform((v) => (/(Z|[+-]\d{2}:?\d{2})$/.test(v) ? v : `${v.length === 16 ? `${v}:00` : v}-03:00`))
        .refine((v) => !Number.isNaN(Date.parse(v)), "Data/hora inválida")
        .transform((v) => new Date(v).toISOString());
      break;
    case "select":
      s = z.enum((f.options ?? []).map((o) => o.value) as [string, ...string[]], { error: "Opção inválida" });
      break;
    case "relation":
      s = z.string().uuid("Seleção inválida");
      break;
    case "boolean":
      return z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
    case "document":
      s = z
        .string()
        .transform(onlyDigits)
        .refine(isValidDocument, "CPF/CNPJ inválido");
      break;
    case "uf":
      s = z.string().regex(/^[A-Z]{2}$/, "UF inválida");
      break;
    default:
      s = z.string().trim();
      if (f.maxLength) s = (s as z.ZodString).max(f.maxLength, `Máximo de ${f.maxLength} caracteres`);
      if (f.required) s = (s as z.ZodString).min(1, "Campo obrigatório");
  }
  return wrap(s, f, false);
}

function wrap(s: z.ZodTypeAny, f: FieldDef, preprocessed: boolean): z.ZodTypeAny {
  if (preprocessed) {
    return f.required ? s.refine((v) => v !== null && v !== undefined, "Campo obrigatório") : s;
  }
  return f.required
    ? z.preprocess(emptyToNull, s.nullable().refine((v) => v !== null && v !== undefined, "Campo obrigatório"))
    : z.preprocess(emptyToNull, s.nullable());
}

/** Campos que a empresa pode usar: tira os que dependem de módulo inativo (na edição, o valor salvo não é tocado). */
export function fieldsForModules(fields: FieldDef[], modules: Set<string>): FieldDef[] {
  return fields.filter((f) => !f.module || modules.has(f.module));
}

/** Gera o schema Zod de um formulário a partir das definições de campo. */
export function buildSchema(fields: FieldDef[], mode: "create" | "update" = "create") {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of fields) {
    if (mode === "update" && f.createOnly) continue;
    shape[f.name] = fieldSchema(f);
  }
  return z.object(shape).strict();
}

export function formDataToObject(fd: FormData, fields: FieldDef[]) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = fd.get(f.name);
    out[f.name] = f.type === "boolean" ? v === "on" : typeof v === "string" ? v : null;
  }
  return out;
}

export function flattenErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
