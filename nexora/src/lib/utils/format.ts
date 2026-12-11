const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlCompact = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
const num = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
const pct = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export function money(value: number | string | null | undefined) {
  return brl.format(Number(value ?? 0));
}
export function moneyCompact(value: number | string | null | undefined) {
  return brlCompact.format(Number(value ?? 0));
}
export function number(value: number | string | null | undefined) {
  return num.format(Number(value ?? 0));
}
export function percent(value: number) {
  return pct.format(value);
}

/** Variação percentual segura (null quando a base é zero). */
export function delta(current: number, previous: number): number | null {
  if (!previous) return null;
  return (current - previous) / Math.abs(previous);
}

/** Fuso usado para exibir datas: o servidor roda em UTC, os clientes estão no Brasil. */
const TZ = "America/Sao_Paulo";

export function date(value: string | Date | null | undefined) {
  if (!value) return "—";
  // Data pura (AAAA-MM-DD) é um dia do calendário: meio-dia UTC nunca muda de dia em nenhum fuso do Brasil
  const d = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return d.toLocaleDateString("pt-BR", { timeZone: TZ });
}

export function dateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: TZ });
}

export function relativeTime(value: string | Date) {
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
  if (Math.abs(diff) < 60) return "agora";
  if (Math.abs(diff) < 3600) return rtf.format(-Math.round(diff / 60), "minute");
  if (Math.abs(diff) < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  if (Math.abs(diff) < 86400 * 30) return rtf.format(-Math.round(diff / 86400), "day");
  return date(value);
}

export function docNumber(prefix: string, n: number | null | undefined) {
  return n ? `${prefix}-${String(n).padStart(5, "0")}` : "—";
}

export function formatDocument(doc: string | null | undefined) {
  if (!doc) return "—";
  if (doc.length === 11) return doc.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (doc.length === 14) return doc.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return doc;
}

export function initials(name: string | null | undefined) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/** Dias inteiros desde uma data (positivo = passado). */
export function daysSince(value: string | Date) {
  const d = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

/** Dias inteiros até uma data (arredondado para cima, nunca negativo). */
export function daysUntil(value: string | Date) {
  return Math.max(0, Math.ceil((new Date(value).getTime() - Date.now()) / 86400000));
}

export function isoDateOffset(days: number) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}
