import { todayISO } from "@/lib/utils/dates";
import type { FieldDef, Option } from "./types";

/**
 * Valores iniciais de um cadastro NOVO: datas com `defaultToday` e relações com `preselectSingle`
 * quando só há uma opção (ex.: empresa com 1 depósito). Só preenche a tela; o usuário pode trocar.
 */
export function newRecordDefaults(fields: FieldDef[], options: Record<string, Option[]>, today = todayISO()): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    if (f.type === "date" && f.defaultToday) out[f.name] = today;
    const opts = options[f.name] ?? [];
    if (f.type === "relation" && f.preselectSingle && opts.length === 1) out[f.name] = opts[0].value;
  }
  return out;
}
