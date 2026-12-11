"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Checkbox, Field, Input } from "@/components/ui/input";
import { changePlan, startCheckout, type BillingState } from "@/lib/actions/billing";
import { money } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

type Plan = { id: string; code: string; name: string; description: string; rank: number; price_monthly: number; price_yearly: number; highlight: boolean; features: string[] };

const METHODS = [
  { value: "PIX", label: "PIX", hint: "Confirmação em segundos" },
  { value: "BOLETO", label: "Boleto", hint: "Compensa em até 3 dias úteis" },
  { value: "CREDIT_CARD", label: "Cartão de crédito", hint: "Renovação automática" },
];

export function PlanPicker({ plans, currentCode, currentCycle, mode, configured, defaultDocument, intent }: {
  intent?: { plan: string; cycle: "monthly" | "yearly" } | null;
  plans: Plan[]; currentCode: string | null; currentCycle: "monthly" | "yearly"; mode: "checkout" | "change"; configured: boolean; defaultDocument: string;
}) {
  const [cycle, setCycle] = useState<"monthly" | "yearly">(intent?.cycle ?? currentCycle);
  const [plan, setPlan] = useState<string>(intent?.plan ?? currentCode ?? plans.find((p) => p.highlight)?.code ?? plans[0]?.code ?? "");
  const [method, setMethod] = useState("PIX");
  const [state, action, pending] = useActionState<BillingState, FormData>(mode === "change" ? changePlan : startCheckout, {});
  const selected = plans.find((p) => p.code === plan);
  const unchanged = mode === "change" && plan === currentCode && cycle === currentCycle;

  return (
    <Card>
      <CardHeader
        title={mode === "change" ? "Alterar plano" : "Contratar plano"}
        description={mode === "change" ? "Upgrades e downgrades ajustam o valor a partir da próxima cobrança." : "Escolha o plano e a forma de pagamento. A cobrança é gerada pelo Asaas."}
        action={
          <div className="flex rounded-lg border border-border bg-surface-2 p-0.5 text-[12.5px]" role="radiogroup" aria-label="Ciclo">
            {(["monthly", "yearly"] as const).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={cycle === c} onClick={() => setCycle(c)}
                className={cn("rounded-md px-3 py-1 font-medium text-muted", cycle === c && "bg-surface text-foreground shadow-card")}>
                {c === "monthly" ? "Mensal" : <>Anual <span className="text-primary-ink">−17%</span></>}
              </button>
            ))}
          </div>
        }
      />
      <CardBody>
        <form action={action} className="space-y-6">
          <input type="hidden" name="plan" value={plan} />
          <input type="hidden" name="cycle" value={cycle} />
          <input type="hidden" name="method" value={method} />

          <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Plano">
            {plans.map((p) => {
              const active = plan === p.code;
              const price = cycle === "yearly" ? p.price_yearly / 12 : p.price_monthly;
              return (
                <button key={p.code} type="button" role="radio" aria-checked={active} onClick={() => setPlan(p.code)}
                  className={cn("relative flex flex-col rounded-xl border bg-surface p-5 text-left transition-all",
                    active ? "border-primary ring-[3px] ring-primary/12" : "border-border hover:border-border-strong")}>
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold">{p.name}</span>
                    {p.highlight && <Badge tone="pink">Mais escolhido</Badge>}
                    {currentCode === p.code && <Badge tone="dark">Atual</Badge>}
                  </div>
                  <p className="mt-1 text-[12.5px] leading-snug text-muted">{p.description}</p>
                  <p className="mt-4 flex items-baseline gap-1">
                    <span className="text-[26px] font-semibold tracking-[-0.03em] tabular">{money(price)}</span>
                    <span className="text-[12.5px] text-muted">/mês</span>
                  </p>
                  <p className="text-[12px] text-subtle">{cycle === "yearly" ? `${money(p.price_yearly)} cobrados por ano` : "cobrança mensal"}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-border pt-4">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2 text-[12.5px]"><Check className="mt-0.5 size-3.5 shrink-0 text-primary" />{f}</li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          {mode === "checkout" && (
            <div className="grid gap-5 border-t border-border pt-6 md:grid-cols-[1fr_280px]">
              <div>
                <p className="text-[13px] font-medium">Forma de pagamento</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Forma de pagamento">
                  {METHODS.map((m) => (
                    <button key={m.value} type="button" role="radio" aria-checked={method === m.value} onClick={() => setMethod(m.value)}
                      className={cn("rounded-lg border px-3 py-2.5 text-left", method === m.value ? "border-primary bg-primary-soft" : "border-border hover:border-border-strong")}>
                      <span className="block text-[13px] font-medium">{m.label}</span>
                      <span className="block text-[11.5px] text-muted">{m.hint}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <Field label="CPF ou CNPJ do pagador" htmlFor="document" required error={state.fields?.document}>
                  <Input id="document" name="document" defaultValue={defaultDocument} inputMode="numeric" placeholder="Somente números" aria-invalid={!!state.fields?.document} />
                </Field>
                <Field label="Cupom de desconto" htmlFor="coupon" error={state.fields?.coupon}>
                  <Input id="coupon" name="coupon" placeholder="Opcional" className="[&:not(:placeholder-shown)]:uppercase" aria-invalid={!!state.fields?.coupon} />
                </Field>
              </div>
            </div>
          )}

          {mode === "checkout" && selected && (
            <div className="rounded-lg border border-border bg-surface-2 p-4 text-[13px] leading-relaxed">
              <p className="font-medium">Resumo da contratação</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-muted">
                <li>Plano {selected.name}, {cycle === "yearly" ? "cobrança anual" : "cobrança mensal"} de <strong className="text-foreground">{money(cycle === "yearly" ? selected.price_yearly : selected.price_monthly)}</strong>, renovada automaticamente.</li>
                <li>Você pode cancelar quando quiser em Configurações › Plano e cobrança; o acesso segue até o fim do período pago.</li>
                <li>Arrependimento: em até 7 dias da primeira contratação, devolvemos o valor pago (art. 49 do CDC).</li>
              </ul>
              <label className="mt-3 flex items-start gap-2.5">
                <Checkbox name="accept" className="mt-0.5" aria-invalid={!!state.fields?.accept} />
                <span>Li e aceito os <a href="/termos" target="_blank" className="font-medium text-primary-ink underline">Termos de uso</a>, a <a href="/privacidade" target="_blank" className="font-medium text-primary-ink underline">Política de privacidade</a> e as condições acima.</span>
              </label>
              {state.fields?.accept && <p className="mt-1.5 text-[12.5px] text-danger">{state.fields.accept}</p>}
            </div>
          )}

          {state.error && <p className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger" role="alert">{state.error}</p>}
          {state.ok && <p className="rounded-md bg-success-soft px-3 py-2 text-[13px] text-success" role="status">{state.ok}</p>}

          <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
            <p className="text-[12.5px] text-muted">
              {selected && <>Total: <strong className="text-foreground tabular">{money(cycle === "yearly" ? selected.price_yearly : selected.price_monthly)}</strong> por {cycle === "yearly" ? "ano" : "mês"}{mode === "checkout" ? " · você será levado à página segura do Asaas" : ""}</>}
            </p>
            <Button type="submit" size="lg" loading={pending} disabled={!configured || unchanged}>
              {mode === "change" ? "Confirmar alteração" : "Continuar para pagamento"}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
