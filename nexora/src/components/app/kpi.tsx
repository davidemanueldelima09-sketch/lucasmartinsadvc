import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { percent } from "@/lib/utils/format";
import { AnimatedValue } from "./animated-value";

export function Kpi({
  label, value, delta, hint, href, tone, invertDelta,
}: { label: string; value: string; delta?: number | null; hint?: string; href?: string; tone?: "warning" | "danger" | "ai"; invertDelta?: boolean }) {
  const good = delta !== null && delta !== undefined && (invertDelta ? delta < 0 : delta > 0);
  const body = (
    <div className={cn("group relative h-full overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card transition-[border-color,box-shadow,transform] duration-300", href && "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-pop")}>
      <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-muted">
        {tone === "warning" && <span className="size-1.5 rounded-full bg-yellow ring-2 ring-yellow/25" />}
        {tone === "danger" && <span className="size-1.5 rounded-full bg-primary ring-2 ring-primary/20" />}
        {tone === "ai" && <span className="size-1.5 rounded-full bg-ai ring-2 ring-ai/20" />}
        {label}
      </p>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-[linear-gradient(90deg,#4aa8e0,#ff168d)] transition-transform duration-500 group-hover:scale-x-100" />
      <p className="mt-2 truncate text-[19px] font-semibold leading-none tracking-[-0.03em] tabular sm:text-[24px]"><AnimatedValue value={value} /></p>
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
