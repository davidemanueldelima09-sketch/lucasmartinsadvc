import { z } from "zod";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_RANGE_DAYS = 366;

/** Fuso do negócio. O servidor (Vercel) roda em UTC: sem isso, depois das 21h "hoje" já seria amanhã. */
export const BUSINESS_TZ = "America/Sao_Paulo";
const DAY_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TZ, year: "numeric", month: "2-digit", day: "2-digit" });

/** Data de hoje (AAAA-MM-DD) no horário de Brasília, igual no servidor e no navegador. */
export function todayISO(now = new Date()) {
  return DAY_FMT.format(now);
}

export function monthStartISO(now = new Date()) {
  return `${todayISO(now).slice(0, 7)}-01`;
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
}

/** Período opcional (de/ate) com padrão no mês corrente e limite de 366 dias. */
export function periodSchemaWith<T extends z.ZodRawShape>(extra: T) {
  return z
    .object({
      de: z.string().regex(ISO, "Use AAAA-MM-DD").optional(),
      ate: z.string().regex(ISO, "Use AAAA-MM-DD").optional(),
      ...extra,
    })
    .strict()
    .transform((v) => {
      const o = v as { de?: string; ate?: string } & Record<string, unknown>;
      return { ...o, de: o.de ?? monthStartISO(), ate: o.ate ?? todayISO() } as z.output<z.ZodObject<T>> & { de: string; ate: string };
    })
    .refine((v) => !Number.isNaN(Date.parse(v.de)) && !Number.isNaN(Date.parse(v.ate)), "Data inválida")
    .refine((v) => v.de <= v.ate, "A data inicial deve ser anterior à final")
    .refine((v) => daysBetween(v.de, v.ate) <= MAX_RANGE_DAYS, `Período máximo de ${MAX_RANGE_DAYS} dias`);
}

export const periodSchema = periodSchemaWith({});
