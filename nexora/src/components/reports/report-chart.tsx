"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, moneyCompact, number } from "@/lib/utils/format";

type Series = { key: string; label: string };
const COLORS = ["var(--chart-1)", "var(--chart-2)"];

export function ReportChart({
  data, series, format = "money", ariaLabel, emptyText = "Sem dados no período.",
}: { data: Record<string, string | number>[]; series: Series[]; format?: "money" | "number"; ariaLabel: string; emptyText?: string }) {
  const fmt = format === "money" ? money : (v: number) => number(v);
  const empty = !data.some((d) => series.some((s) => Number(d[s.key])));
  if (empty) {
    return <div className="grid h-60 place-items-center rounded-lg border border-dashed border-border-strong text-[13px] text-muted">{emptyText}</div>;
  }
  return (
    <div>
      {series.length > 1 && (
        <div className="mb-3 flex items-center gap-4 text-[12px] text-muted" aria-hidden>
          {series.map((s, i) => (
            <span key={s.key} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: COLORS[i] }} />{s.label}</span>
          ))}
        </div>
      )}
      <div className="h-60" role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ left: 0, right: 4, top: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--chart-axis)", fontSize: 11 }} dy={6} />
            <YAxis tickLine={false} axisLine={false} width={format === "money" ? 64 : 32} allowDecimals={format === "money"} tick={{ fill: "var(--chart-axis)", fontSize: 11 }} tickFormatter={(v) => (format === "money" ? moneyCompact(v) : String(v))} />
            <Tooltip
              cursor={{ fill: "var(--surface-2)" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="min-w-40 rounded-lg border border-border bg-surface px-3 py-2.5 text-[12.5px] shadow-pop">
                    <p className="mb-1.5 font-medium capitalize">{label}</p>
                    {payload.map((p) => (
                      <p key={String(p.dataKey)} className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-muted"><span className="size-2 rounded-sm" style={{ background: p.color }} />{series.find((s) => s.key === p.dataKey)?.label}</span>
                        <span className="tabular text-foreground">{fmt(Number(p.value))}</span>
                      </p>
                    ))}
                  </div>
                ) : null
              }
            />
            {series.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} fill={COLORS[i]} radius={[4, 4, 0, 0]} maxBarSize={series.length > 1 ? 22 : 36} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead><tr><th>Mês</th>{series.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead>
        <tbody>{data.map((d) => <tr key={String(d.label)}><td>{d.label}</td>{series.map((s) => <td key={s.key}>{fmt(Number(d[s.key]))}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
