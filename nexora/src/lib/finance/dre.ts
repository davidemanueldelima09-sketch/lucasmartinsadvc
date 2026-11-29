export type DreRow = { group: string; category: string; type: "income" | "expense" | string; amount: number };
export type DreLine = { label: string; value: number; kind: "group" | "detail" | "total" | "result" };

const GROUPS: { key: string; label: string; sign: 1 | -1 }[] = [
  { key: "gross_revenue", label: "Receita bruta", sign: 1 },
  { key: "deductions", label: "(-) Deduções da receita", sign: -1 },
  { key: "cogs", label: "(-) Custos (CMV/CSP)", sign: -1 },
  { key: "operating_expense", label: "(-) Despesas operacionais", sign: -1 },
  { key: "administrative_expense", label: "(-) Despesas administrativas", sign: -1 },
  { key: "financial_result", label: "(+/-) Resultado financeiro", sign: 1 },
  { key: "other", label: "(+/-) Outros", sign: 1 },
  { key: "taxes", label: "(-) Impostos sobre o lucro", sign: -1 },
];

/** Monta o DRE gerencial a partir das linhas agregadas (regime de caixa). Função pura e testável. */
export function computeDre(rows: DreRow[]) {
  const signed = (r: DreRow) => (r.type === "income" ? r.amount : -r.amount);
  const byGroup = (g: string) => rows.filter((r) => r.group === g);
  const total = (g: string) => byGroup(g).reduce((a, r) => a + signed(r), 0);

  const lines: DreLine[] = [];
  const pushGroup = (key: string) => {
    const g = GROUPS.find((x) => x.key === key)!;
    lines.push({ label: g.label, value: total(key), kind: "group" });
    byGroup(key).forEach((r) => lines.push({ label: r.category, value: signed(r), kind: "detail" }));
  };

  const gross = total("gross_revenue");
  pushGroup("gross_revenue");
  pushGroup("deductions");
  const net = gross + total("deductions");
  lines.push({ label: "= Receita líquida", value: net, kind: "total" });
  pushGroup("cogs");
  const grossProfit = net + total("cogs");
  lines.push({ label: "= Lucro bruto", value: grossProfit, kind: "total" });
  pushGroup("operating_expense");
  pushGroup("administrative_expense");
  const ebit = grossProfit + total("operating_expense") + total("administrative_expense");
  lines.push({ label: "= Resultado operacional", value: ebit, kind: "total" });
  pushGroup("financial_result");
  pushGroup("other");
  const beforeTax = ebit + total("financial_result") + total("other");
  lines.push({ label: "= Resultado antes dos impostos", value: beforeTax, kind: "total" });
  pushGroup("taxes");
  const result = beforeTax + total("taxes");
  lines.push({ label: "= Resultado líquido", value: result, kind: "result" });

  return { lines, grossRevenue: gross, netRevenue: net, grossProfit, operatingResult: ebit, netResult: result };
}
