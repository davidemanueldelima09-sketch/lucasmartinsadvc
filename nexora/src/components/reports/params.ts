import { z } from "zod";
import { addDays, daysBetween, todayISO } from "@/lib/utils/dates";

export const REPORT_TYPES = ["vendas", "produtos", "clientes", "financeiro", "dre", "estoque"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
export const REPORT_TABS = ["vendas", "financeiro", "estoque", "clientes"] as const;
export type ReportTab = (typeof REPORT_TABS)[number];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function defaultFrom(now = new Date()) {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() - 5, 1));
  return d.toISOString().slice(0, 10);
}

export const rangeSchema = z
  .object({
    from: z.string().regex(ISO).optional().catch(undefined),
    to: z.string().regex(ISO).optional().catch(undefined),
  })
  .transform((v) => ({ from: v.from ?? defaultFrom(), to: v.to ?? todayISO() }))
  .refine((v) => !Number.isNaN(Date.parse(v.from)) && !Number.isNaN(Date.parse(v.to)), { message: "Data inválida" })
  .refine((v) => v.from <= v.to, { message: "A data inicial deve ser anterior à final" })
  .refine((v) => daysBetween(v.from, v.to) <= 366, { message: "Período máximo de 366 dias" });

/** Parâmetros da página: período inválido cai no padrão (últimos 6 meses). */
export function pageParams(sp: Record<string, string | undefined>) {
  const tab = (REPORT_TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as ReportTab) : "vendas";
  const parsed = rangeSchema.safeParse({ from: sp.from, to: sp.to });
  const range = parsed.success ? parsed.data : { from: defaultFrom(), to: todayISO() };
  return { tab, ...range, invalid: !parsed.success };
}

/** Parâmetros da exportação: estritos (erro 400 se inválidos). */
export const exportSchema = z
  .object({
    type: z.enum(REPORT_TYPES),
    format: z.enum(["xlsx", "pdf"]),
    from: z.string().regex(ISO, "Data inicial inválida").optional(),
    to: z.string().regex(ISO, "Data final inválida").optional(),
  })
  .transform((v) => ({ ...v, from: v.from ?? defaultFrom(), to: v.to ?? todayISO() }))
  .refine((v) => v.from <= v.to, { message: "A data inicial deve ser anterior à final" })
  .refine((v) => daysBetween(v.from, v.to) <= 366, { message: "Período máximo de 366 dias" });

export { addDays };
