"use client";

import { useActionState, useMemo, useState } from "react";
import { Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Icon } from "./icon";
import { saveModules, type OnboardingState } from "@/lib/actions/onboarding";
import type { ModuleChoice } from "@/lib/modules";
import { cn } from "@/lib/utils/cn";

const PLAN_BY_RANK: Record<number, string> = { 1: "Start", 2: "Pro", 3: "Business" };
const GROUPS = [
  { level: "essential", title: "Essenciais para o seu segmento", tone: "pink" as const },
  { level: "recommended", title: "Recomendados", tone: "purple" as const },
  { level: "optional", title: "Opcionais", tone: "neutral" as const },
  { level: null, title: "Outros módulos", tone: "neutral" as const },
];

export function ModulePicker({ choices, planRank, onboarding, readOnly }: { choices: ModuleChoice[]; planRank: number; onboarding?: boolean; readOnly?: boolean }) {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(saveModules, {});
  const selectable = useMemo(() => choices.filter((c) => !c.is_core), [choices]);
  // No onboarding, os essenciais (do segmento e do nicho) já vêm marcados quando o plano permite
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(selectable.filter((c) => c.enabled || (onboarding && c.level === "essential" && c.min_plan_rank <= planRank)).map((c) => c.key)),
  );
  const recommendedAvailable = selectable.filter((c) => c.level === "recommended" && c.min_plan_rank <= planRank);

  const toggle = (key: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  return (
    <form action={action} className="mt-8 space-y-8 pb-4">
      {onboarding && <input type="hidden" name="_onboarding" value="1" />}
      {[...selected].map((k) => <input key={k} type="hidden" name="modules" value={k} />)}

      {GROUPS.map((g) => {
        const items = selectable.filter((c) => c.level === g.level);
        if (!items.length) return null;
        return (
          <section key={String(g.level)}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{g.title}</h2>
              {g.level === "recommended" && !readOnly && recommendedAvailable.length > 0 && (
                <button
                  type="button"
                  className="text-[13px] font-medium text-ai-ink hover:underline"
                  onClick={() => setSelected((s) => new Set([...s, ...recommendedAvailable.map((r) => r.key)]))}
                >
                  Selecionar todos os recomendados
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((m) => {
                const locked = m.min_plan_rank > planRank;
                const on = selected.has(m.key);
                return (
                  <button
                    type="button"
                    key={m.key}
                    disabled={locked || readOnly}
                    onClick={() => toggle(m.key)}
                    aria-pressed={on}
                    className={cn(
                      "relative flex flex-col items-start rounded-xl border bg-background p-4 text-left transition-all",
                      on ? "border-primary ring-[3px] ring-primary/12" : "border-border hover:border-border-strong",
                      locked && "cursor-not-allowed opacity-60",
                    )}
                  >
                    <div className="flex w-full items-center gap-2.5">
                      <span className={cn("grid size-8 place-items-center rounded-lg", on ? "bg-primary text-white" : m.category === "ai" ? "bg-ai-soft text-ai-ink" : "bg-surface-2")}>
                        <Icon name={m.icon} className="size-4" />
                      </span>
                      <span className="text-[13.5px] font-semibold">{m.name}</span>
                      <span className={cn("ml-auto grid size-5 place-items-center rounded-full border", on ? "border-primary bg-primary text-white" : "border-border-strong")}>
                        {locked ? <Lock className="size-3 text-muted" /> : on ? <Check className="size-3" /> : null}
                      </span>
                    </div>
                    <p className="mt-2.5 text-[12.5px] leading-snug text-muted">{m.reason || m.description}</p>
                    {locked && <Badge tone="yellow" className="mt-3">Disponível no plano {PLAN_BY_RANK[m.min_plan_rank]}</Badge>}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      {state.error && <p className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger" role="alert">{state.error}</p>}
      {!readOnly && (
        <div className="sticky bottom-4 flex flex-col items-stretch gap-2 rounded-xl border border-border bg-background/90 p-3 shadow-pop backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pl-5">
          <span className="text-center text-[13px] text-muted sm:text-left"><strong className="text-foreground">{selected.size}</strong> módulo{selected.size === 1 ? "" : "s"} selecionado{selected.size === 1 ? "" : "s"} + núcleo</span>
          <Button type="submit" size={onboarding ? "lg" : "md"} loading={pending} className="w-full sm:w-auto">{onboarding ? "Concluir e abrir o painel" : "Salvar módulos"}</Button>
        </div>
      )}
    </form>
  );
}
