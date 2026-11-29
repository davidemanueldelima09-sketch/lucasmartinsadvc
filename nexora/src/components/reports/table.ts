/** Estrutura tabular comum para tela e exportação. */
export type ColFormat = "text" | "money" | "number" | "date" | "percent";
export type ReportTable = {
  title: string;
  columns: { key: string; label: string; format?: ColFormat }[];
  rows: Record<string, string | number | null>[];
  totals?: Record<string, string | number | null>;
};

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const num = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

export function formatCell(v: string | number | null | undefined, f: ColFormat = "text"): string {
  if (v === null || v === undefined || v === "") return "—";
  switch (f) {
    case "money": return brl.format(Number(v));
    case "number": return num.format(Number(v));
    case "percent": return `${num.format(Number(v))}%`;
    case "date": {
      const s = String(v);
      return /^\d{4}-\d{2}-\d{2}/.test(s) ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : s;
    }
    default: return String(v);
  }
}

export const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Lista de meses (AAAA-MM) cobrindo o intervalo. */
export function monthsBetween(from: string, to: string) {
  const out: string[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7));
  const ey = Number(to.slice(0, 4));
  const em = Number(to.slice(5, 7));
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return out;
}

export function monthLabel(ym: string) {
  return `${MONTHS[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`;
}
