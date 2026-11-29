import { Badge } from "@/components/ui/badge";
import { getPath } from "@/lib/resources/data";
import type { ColumnDef } from "@/lib/resources/types";
import { date, dateTime, docNumber, formatDocument, money, number } from "@/lib/utils/format";

export function Cell({ col, row }: { col: ColumnDef; row: Record<string, unknown> }) {
  const v = getPath(row, col.path ?? col.key);
  if (v === null || v === undefined || v === "") return <span className="text-subtle">—</span>;
  switch (col.format) {
    case "money":
      return <span className="tabular">{money(v as number)}</span>;
    case "number":
      return <span className="tabular">{number(v as number)}</span>;
    case "date":
      return <span className="tabular text-muted">{date(v as string)}</span>;
    case "datetime":
      return <span className="tabular text-muted">{dateTime(v as string)}</span>;
    case "document":
      return <span className="tabular text-muted">{formatDocument(v as string)}</span>;
    case "doc-number":
      return <span className="font-mono text-[12.5px]">{docNumber(col.prefix ?? "", v as number)}</span>;
    case "boolean":
      return v ? <Badge tone="green" dot>Sim</Badge> : <Badge>Não</Badge>;
    case "badge": {
      const [label, tone] = col.badges?.[String(v)] ?? [String(v), "neutral" as const];
      return <Badge tone={tone} dot>{label}</Badge>;
    }
    default:
      return <span>{String(v)}</span>;
  }
}
