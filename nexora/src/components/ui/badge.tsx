import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium leading-4 whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-surface-2 text-muted ring-1 ring-inset ring-border",
        pink: "bg-primary-soft text-primary-ink",
        purple: "bg-ai-soft text-ai-ink",
        yellow: "bg-warning-soft text-warning-ink ring-1 ring-inset ring-[#ffe500]/40",
        green: "bg-success-soft text-success",
        red: "bg-danger-soft text-danger",
        dark: "bg-foreground text-background",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;

export function Badge({ className, tone, dot, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants> & { dot?: boolean }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" />}
      {props.children}
    </span>
  );
}
