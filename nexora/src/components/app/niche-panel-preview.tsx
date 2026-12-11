import { CalendarClock, CircleDollarSign, Factory, ShoppingBag, Wrench, Boxes } from "lucide-react";
import { stepText, type Focus, type Niche } from "@/lib/niches";
import { Icon } from "@/components/app/icon";
import { cn } from "@/lib/utils/cn";

const FOCUS: Record<Focus, { label: string; icon: React.ReactNode }> = {
  agenda: { label: "Agenda do dia", icon: <CalendarClock className="size-4" /> },
  sales: { label: "Vendas e pedidos", icon: <ShoppingBag className="size-4" /> },
  stock: { label: "Estoque e reposição", icon: <Boxes className="size-4" /> },
  services: { label: "Ordens de serviço", icon: <Wrench className="size-4" /> },
  production: { label: "Produção e custos", icon: <Factory className="size-4" /> },
  finance: { label: "Caixa e recebimentos", icon: <CircleDollarSign className="size-4" /> },
};

/** "Como vai ser o seu painel": mostrado na hora da compra, com base no nicho escolhido. */
export function NichePanelPreview({ niche, className }: { niche: Niche; className?: string }) {
  const terms = [niche.vocab.customers, niche.vocab.orders, niche.vocab.appointments].filter(Boolean).join(", ");
  return (
    <section aria-labelledby="niche-preview-title" className={cn("rounded-xl border border-border bg-surface p-5 sm:p-6", className)}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-white"><Icon name={niche.icon} className="size-[18px]" /></span>
        <div className="min-w-0">
          <h2 id="niche-preview-title" className="text-[16px] font-semibold tracking-[-0.01em]">Como vai funcionar o painel do seu {niche.business}</h2>
          <p className="mt-0.5 text-[13.5px] text-muted">{niche.tagline}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Em destaque ao entrar</p>
          <ul className="mt-2 space-y-1.5">
            {niche.focus.map((f) => (
              <li key={f} className="flex items-center gap-2 text-[13.5px]"><span className="text-primary-ink">{FOCUS[f].icon}</span>{FOCUS[f].label}</li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] text-muted">O painel usa os seus termos: {terms.toLowerCase()}.</p>
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Atalhos no topo</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {niche.actions.map((a) => <span key={a.label} className="rounded-full border border-border bg-background px-3 py-1 text-[12.5px] font-medium">{a.label}</span>)}
          </div>
          <ul className="mt-3 space-y-1.5">
            {niche.how.slice(0, 2).map((h) => (
              <li key={h.title} className="text-[12.5px] text-muted"><strong className="font-medium text-foreground">{h.title}.</strong> {h.text}</li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Seus primeiros passos</p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-[13px]">
            {niche.firstSteps.map(stepText).map((s) => <li key={s}>{s}</li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}
