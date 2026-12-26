"use client";
import { useState } from "react";
import { Check, CreditCard, Sparkles } from "lucide-react";
import { choosePlan } from "@/lib/actions/onboarding";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export type StartPlan = { code: string; name: string; description: string; price_monthly: number; price_yearly: number; trial_days: number; highlight: boolean; features: string[] };

export function PlanStart({ plans, trialAvailable, preferred, defaultCycle, buyNow }: {
  plans: StartPlan[]; trialAvailable: boolean; preferred?: string; defaultCycle: "monthly" | "yearly"; buyNow: boolean;
}) {
  const [cycle, setCycle] = useState(defaultCycle);
  return (
    <div className="mt-8">
      <div className="flex rounded-lg border border-border bg-background p-0.5 text-[13px] w-fit" role="radiogroup" aria-label="Ciclo">
        {(["monthly", "yearly"] as const).map((c) => (
          <button key={c} type="button" role="radio" aria-checked={cycle === c} onClick={() => setCycle(c)}
            className={cn("rounded-md px-3.5 py-1.5 font-medium text-muted", cycle === c && "bg-surface-2 text-foreground")}>
            {c === "monthly" ? "Mensal" : <>Anual <span className="text-primary-ink">−17%</span></>}
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {plans.map((p) => {
          const price = cycle === "yearly" ? p.price_yearly / 12 : p.price_monthly;
          const chosen = preferred === p.code;
          const focus = preferred ? chosen : p.highlight;
          // Com plano escolhido no site, só ele recebe os botões em destaque.
          const dimmed = Boolean(preferred) && !chosen;
          return (
            <form key={p.code} action={choosePlan} aria-label={`Plano ${p.name}`} aria-current={chosen ? "true" : undefined}
              data-testid={chosen ? "preferred-plan" : undefined}
              className={cn("flex flex-col rounded-2xl border bg-background p-6", focus ? "border-primary ring-[3px] ring-primary/15" : "border-border", chosen && "max-md:order-first")}>
              <input type="hidden" name="plan" value={p.code} />
              <input type="hidden" name="cycle" value={cycle} />
              {chosen && (
                <p className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11.5px] font-medium text-primary-ink">
                  <Check className="size-3" /> Plano que você escolheu
                </p>
              )}
              <p className="text-[17px] font-semibold">{p.name}</p>
              <p className="mt-1 min-h-10 text-[13px] text-muted">{p.description}</p>
              <p className="mt-4"><span className="text-[30px] font-bold tracking-[-0.03em]">{money(price)}</span><span className="text-[13px] text-muted">/mês</span></p>
              {cycle === "yearly" && <p className="text-[12px] text-muted">{money(p.price_yearly)} cobrados por ano</p>}
              <ul className="mt-4 flex-1 space-y-1.5 text-[13px]">
                {p.features.slice(0, 6).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-primary" />{f}</li>)}
              </ul>
              <div className="mt-6 space-y-2">
                <Button type="submit" name="mode" value="subscribe" className="w-full" variant={(buyNow || !trialAvailable) && !dimmed ? "primary" : "outline"}>
                  <CreditCard /> Assinar {p.name}
                </Button>
                {trialAvailable && p.trial_days > 0 && (
                  <Button type="submit" name="mode" value="trial" className="w-full" variant={buyNow ? "ghost" : dimmed ? "outline" : "primary"}>
                    <Sparkles /> Testar grátis por {p.trial_days} {p.trial_days === 1 ? "dia" : "dias"}
                  </Button>
                )}
              </div>
            </form>
          );
        })}
      </div>
      <p className="mt-5 text-[12.5px] text-subtle">
        {trialAvailable
          ? "Teste grátis: sem cartão. Ao fim do período, o painel fica bloqueado até você assinar — nada é cobrado automaticamente."
          : "Você já usou o teste grátis nesta conta. Escolha um plano para assinar."}
        {" "}Assinar: o painel é liberado assim que o pagamento (PIX, boleto ou cartão) for confirmado.
      </p>
    </div>
  );
}
