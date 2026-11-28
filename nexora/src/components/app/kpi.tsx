import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { percent } from "@/lib/utils/format";

export function Kpi({
  label, value, delta, hint, href, tone, invertDelta,
}: { label: string; value: string; delta?: number | null; hint?: string; href?: string; tone?: "warning" | "danger" | "ai"; invertDelta?: boolean }) {
  const good = delta !== null && delta !== undefined && (invertDelta ? delta < 0 : delta > 0);
  const body = (
    <div className={cn("group relative h-full rounded-xl border border-border bg-surface p-4 shadow-card transition-colors", href && "hover:border-border-strong")}>
      <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-muted">
        {tone === "warning" && <span className="size-1.5 rounded-full bg-yellow ring-2 ring-yellow/25" />}
        {tone === "danger" && <span className="size-1.5 rounded-full bg-primary ring-2 ring-primary/20" />}
        {tone === "ai" && <span className="size-1.5 rounded-full bg-ai ring-2 ring-ai/20" />}
        {label}
      </p>
      <p className="mt-2 truncate text-[19px] font-semibold leading-none tracking-[-0.03em] tabular sm:text-[24px]">{value}</p>
      <div className="mt-2.5 flex items-center gap-2 text-[12px]">
        {delta !== null && delta !== undefined && (
          <span className={cn("inline-flex items-center gap-0.5 rounded px-1 py-px font-medium tabular", good ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
            {delta >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {percent(Math.abs(delta))}
          </span>
        )}
        {hint && <span className="truncate text-subtle">{hint}</span>}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}
