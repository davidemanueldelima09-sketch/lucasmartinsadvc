import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";
import { formatCell, type ReportTable } from "./table";

export function SimpleTable({ table, empty = "Sem dados no período." }: { table: Omit<ReportTable, "title">; empty?: string }) {
  if (!table.rows.length) return <p className="px-5 py-10 text-center text-[13px] text-muted">{empty}</p>;
  const right = (f?: string) => f === "money" || f === "number" || f === "percent";
  return (
    <Table>
      <THead>
        <TR className="hover:bg-transparent">{table.columns.map((c) => <TH key={c.key} className={cn(right(c.format) && "text-right")}>{c.label}</TH>)}</TR>
      </THead>
      <TBody>
        {table.rows.map((r, i) => (
          <TR key={i}>
            {table.columns.map((c, j) => (
              <TD key={c.key} className={cn("text-[13.5px]", right(c.format) && "text-right tabular", j === 0 && "font-medium")}>{formatCell(r[c.key], c.format)}</TD>
            ))}
          </TR>
        ))}
        {table.totals && (
          <TR className="bg-surface-2/60 font-semibold hover:bg-surface-2/60">
            {table.columns.map((c) => <TD key={c.key} className={cn("text-[13.5px]", right(c.format) && "text-right tabular")}>{table.totals![c.key] === undefined ? "" : formatCell(table.totals![c.key], c.format)}</TD>)}
          </TR>
        )}
      </TBody>
    </Table>
  );
}
