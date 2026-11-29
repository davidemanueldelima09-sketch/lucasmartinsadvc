"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { money } from "@/lib/utils/format";

export type PricingPlan = {
  code: string; name: string; description: string; price_monthly: number; price_yearly: number;
  max_users: number; trial_days: number; highlight: boolean; features: string[];
};

export function Pricing({ plans }: { plans: PricingPlan[] }) {
  const [yearly, setYearly] = useState(true);
  const maxSaving = Math.max(0, ...plans.map((p) => (p.price_monthly > 0 ? 1 - p.price_yearly / (p.price_monthly * 12) : 0)));

  return (
    <div>
      <div className="flex justify-center">
        <div className="inline-flex items-center rounded-full border border-border bg-surface-2 p-1" role="group" aria-label="Período de cobrança">
          {[false, true].map((y) => (
            <button
              key={String(y)}
              type="button"
              onClick={() => setYearly(y)}
              aria-pressed={yearly === y}
              className={cn("rounded-full px-4 py-1.5 text-[13.5px] font-medium transition-colors", yearly === y ? "bg-foreground text-background shadow-sm" : "text-muted hover:text-foreground")}
            >
              {y ? "Anual" : "Mensal"}
              {y && maxSaving > 0 && (
                <span className={cn("ml-2 rounded-full px-1.5 py-0.5 text-[11px] font-semibold", yearly ? "bg-[#ff168d] text-white" : "bg-primary-soft text-primary-ink")}>
                  até {Math.round(maxSaving * 100)}% off
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {plans.map((p) => {
          const perMonth = yearly ? p.price_yearly / 12 : p.price_monthly;
          return (
            <div
              key={p.code}
              className={cn(
                "spotlight relative flex flex-col overflow-hidden rounded-3xl border p-8 transition-transform duration-300 hover:-translate-y-1.5",
                p.highlight
                  ? "border-[#ff168d]/50 bg-[linear-gradient(180deg,#cbe8fb,#e4f4fe)] text-navy shadow-[0_40px_90px_-30px_rgba(255,22,141,0.45)]"
                  : "border-border bg-surface hover:shadow-pop",
              )}
            >
              {p.highlight && (
                <>
                  <span className="conic-border pointer-events-none absolute inset-0 rounded-3xl" aria-hidden />
                  <span className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-[#ff168d] opacity-20 blur-[70px]" aria-hidden />
                  <span className="absolute right-6 top-7 rounded-full bg-[#ff168d] px-2.5 py-1 text-[11px] font-semibold text-white">Mais escolhido</span>
                </>
              )}
              <h2 className="relative text-[24px] font-semibold tracking-[-0.03em]">{p.name}</h2>
              <p className={cn("mt-1.5 min-h-10 text-[13.5px] leading-snug", p.highlight ? "text-navy/70" : "text-muted")}>{p.description}</p>
              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-[46px] font-semibold leading-none tracking-[-0.05em] tabular">{money(perMonth).replace(/,00$/, "")}</span>
                <span className={cn("text-[13px]", p.highlight ? "text-navy/70" : "text-muted")}>/mês</span>
              </div>
              <p className={cn("mt-2 h-5 text-[12.5px]", p.highlight ? "text-navy/60" : "text-subtle")}>
                {yearly ? `${money(p.price_yearly)} cobrados por ano` : "cobrado mensalmente"}
              </p>
              <Button asChild size="lg" variant={p.highlight ? "primary" : "outline"} className={cn("mt-6 w-full", p.highlight && "btn-shine")}>
                <a href={`/assinar?plano=${p.code}&ciclo=${yearly ? "anual" : "mensal"}`}>Assinar agora</a>
              </Button>
              <Link
                href={`/cadastro?plano=${p.code}&ciclo=${yearly ? "anual" : "mensal"}`}
                className={cn("mt-3 text-center text-[13.5px] font-medium underline-offset-4 hover:underline", p.highlight ? "text-navy/78" : "text-muted")}
              >
                ou teste {p.trial_days} dias grátis
              </Link>
              <ul className={cn("mt-7 space-y-3 border-t pt-6 text-[14px]", p.highlight ? "border-navy/12" : "border-border")}>
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className={cn("mt-0.5 size-4 shrink-0", p.highlight ? "text-[#ff168d]" : "text-primary")} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
