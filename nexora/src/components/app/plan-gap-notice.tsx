import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

const PLAN_BY_RANK: Record<number, string> = { 1: "Start", 2: "Pro", 3: "Business" };

/** Aviso no onboarding: módulo essencial do nicho que o plano atual não libera (ex.: Produção da padaria no Pro). */
export function PlanGapNotice({ modules, trial, className }: { modules: { key: string; name: string; min_plan_rank: number }[]; trial: boolean; className?: string }) {
  const plan = PLAN_BY_RANK[Math.max(...modules.map((m) => m.min_plan_rank))] ?? "Business";
  const names = modules.map((m) => m.name);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names.at(-1)}` : names[0];
  const plural = names.length > 1;
  return (
    <section role="note" aria-label={`${list} exige o plano ${plan}`} className={cn("flex flex-col gap-3 rounded-xl border border-[#ffe500]/60 bg-warning-soft p-4 sm:flex-row sm:items-center", className)}>
      <AlertTriangle className="size-5 shrink-0 text-warning-ink" aria-hidden />
      <p className="flex-1 text-[13.5px] text-warning-ink">
        <strong className="font-semibold">{list}</strong> {plural ? "são essenciais" : "é essencial"} para o seu tipo de negócio, mas {plural ? "fazem" : "faz"} parte do plano <strong className="font-semibold">{plan}</strong>.
        {" "}{trial ? "Seu teste começa sem" : "Seu painel começa sem"} {plural ? "esses módulos" : "esse módulo"}; os atalhos e passos que dependem {plural ? "deles" : "dele"} só aparecem quando você assinar o {plan}.
      </p>
      <Button asChild size="sm" variant="outline" className="shrink-0 bg-background">
        <Link href="/app/configuracoes/assinatura#contratar">Assinar o {plan}</Link>
      </Button>
    </section>
  );
}
