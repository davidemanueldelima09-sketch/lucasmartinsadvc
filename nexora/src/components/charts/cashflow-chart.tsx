"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, moneyCompact } from "@/lib/utils/format";

type Row = { month: string; income: number; expense: number };

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: { dataKey: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const inc = payload.find((p) => p.dataKey === "income")?.value ?? 0;
  const exp = payload.find((p) => p.dataKey === "expense")?.value ?? 0;
  return (
    <div className="min-w-44 rounded-lg border border-border bg-surface px-3 py-2.5 text-[12.5px] shadow-pop">
      <p className="mb-1.5 font-medium capitalize">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted"><span className="size-2 rounded-sm" style={{ background: p.color }} />{p.dataKey === "income" ? "Receitas" : "Despesas"}</span>
          <span className="tabular text-foreground">{money(p.value)}</span>
        </p>
      ))}
      <p className="mt-1.5 flex justify-between border-t border-border pt-1.5"><span className="text-muted">Resultado</span><span className="tabular font-medium">{money(inc - exp)}</span></p>
    </div>
  );
}

export function CashflowChart({ data }: { data: Row[] }) {
  const rows = data.map((r) => {
    const d = new Date(`${r.month}T12:00:00`);
    return { ...r, label: `${MONTHS[d.getMonth()]}/${String(d.getFullYear()).slice(2)}` };
  });
  if (!rows.some((r) => r.income || r.expense)) {
    return (
      <div className="grid h-64 place-items-center rounded-lg border border-dashed border-border-strong text-center">
        <div>
          <p className="text-[13.5px] font-medium">Sem movimentações liquidadas ainda</p>
          <p className="mt-1 text-[12.5px] text-muted">Liquide receitas e despesas para ver a evolução mensal.</p>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-[12px] text-muted" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--chart-1)]" />Receitas</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--chart-2)]" />Despesas</span>
      </div>
      <div className="h-64" role="img" aria-label="Receitas e despesas liquidadas por mês nos últimos 12 meses">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} barGap={2} barCategoryGap="28%" margin={{ left: 0, right: 4, top: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--chart-axis)", fontSize: 11 }} dy={6} />
            <YAxis tickLine={false} axisLine={false} width={64} tick={{ fill: "var(--chart-axis)", fontSize: 11 }} tickFormatter={(v) => moneyCompact(v)} />
            <Tooltip cursor={{ fill: "var(--surface-2)" }} content={<TooltipBox />} />
            <Bar dataKey="income" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={22} />
            <Bar dataKey="expense" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Receitas e despesas por mês</caption>
        <thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.month}><td>{r.label}</td><td>{money(r.income)}</td><td>{money(r.expense)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
