import { Check, Minus } from "lucide-react";
import { Container, PageIntro } from "@/components/site/section";
import { Pricing, type PricingPlan } from "@/components/site/pricing";
import { createClient } from "@/lib/supabase/server";
import { ErrorState } from "@/components/ui/empty-state";

export const metadata = { title: "Planos", description: "Planos do NEXORA com cobrança mensal ou anual e 14 dias de avaliação gratuita." };

const FAQ = [
  ["Preciso de cartão para testar?", "Não. A avaliação libera o plano Pro completo por 14 dias. Ao final, você escolhe o plano e a forma de pagamento."],
  ["Quais formas de pagamento são aceitas?", "PIX, boleto e cartão de crédito, processados pelo Asaas. Os dados do cartão não passam nem ficam armazenados no NEXORA."],
  ["Posso trocar de plano depois?", "Sim. Upgrade e downgrade podem ser feitos a qualquer momento nas configurações de assinatura."],
  ["E se eu cancelar?", "O acesso continua até o fim do período já pago. Você pode solicitar a exportação dos seus dados conforme a LGPD."],
];

export default async function PlansPage() {
  const supabase = await createClient();
  const [{ data: plans, error }, { data: modules }] = await Promise.all([
    supabase.from("plans").select("code, name, description, rank, price_monthly, price_yearly, max_users, ai_messages_month, trial_days, highlight, plan_features(label, sort_order)").order("rank"),
    supabase.from("modules").select("key, name, min_plan_rank, is_core, category").eq("is_core", false).neq("category", "specialized").order("sort_order"),
  ]);

  const list: (PricingPlan & { rank: number })[] = (plans ?? []).map((p) => ({
    code: p.code, name: p.name, description: p.description, rank: p.rank,
    price_monthly: Number(p.price_monthly), price_yearly: Number(p.price_yearly),
    max_users: p.max_users, ai_messages_month: p.ai_messages_month, trial_days: p.trial_days, highlight: p.highlight,
    features: [...(p.plan_features ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((f) => f.label),
  }));

  return (
    <>
      <PageIntro
        eyebrow="Planos"
        title={<>Preço claro. <span className="text-muted">Sem taxa de implantação.</span></>}
        description="Comece com 14 dias do plano Pro, sem cartão. Escolha mensal ou anual quando estiver pronto."
      />
      <Container className="py-16">
        {error || !list.length ? (
          <ErrorState title="Não foi possível carregar os planos" description="Tente novamente em instantes." />
        ) : (
          <Pricing plans={list} />
        )}

        {list.length > 0 && (
          <section className="mt-20">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Compare os planos</h2>
            <div className="mt-6 overflow-x-auto rounded-xl border border-border scrollbar-thin">
              <table className="w-full min-w-[560px] text-[14px]">
                <thead>
                  <tr className="border-b border-border bg-surface-2">
                    <th className="px-5 py-3 text-left font-medium text-muted">Recurso</th>
                    {list.map((p) => <th key={p.code} className="px-5 py-3 text-center font-semibold">{p.name}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="px-5 py-3">Usuários</td>
                    {list.map((p) => <td key={p.code} className="px-5 py-3 text-center tabular">até {p.max_users}</td>)}
                  </tr>
                  <tr>
                    <td className="px-5 py-3">Consultas ao NEXORA AI por mês</td>
                    {list.map((p) => <td key={p.code} className="px-5 py-3 text-center tabular">{p.ai_messages_month.toLocaleString("pt-BR")}</td>)}
                  </tr>
                  {(modules ?? []).map((m) => (
                    <tr key={m.key}>
                      <td className="px-5 py-3">{m.name}</td>
                      {list.map((p) => (
                        <td key={p.code} className="px-5 py-3 text-center">
                          {m.min_plan_rank <= p.rank ? <Check className="mx-auto size-4 text-primary" aria-label="Incluído" /> : <Minus className="mx-auto size-4 text-subtle" aria-label="Não incluído" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="px-5 py-3">Módulos especializados por segmento</td>
                    {list.map((p) => (
                      <td key={p.code} className="px-5 py-3 text-center">
                        {p.rank >= 3 ? <Check className="mx-auto size-4 text-primary" aria-label="Incluído" /> : <Minus className="mx-auto size-4 text-subtle" aria-label="Não incluído" />}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="mt-20 grid gap-10 md:grid-cols-[1fr_2fr]">
          <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Perguntas frequentes</h2>
          <dl className="divide-y divide-border border-y border-border">
            {FAQ.map(([q, a]) => (
              <div key={q} className="py-5">
                <dt className="text-[15px] font-semibold">{q}</dt>
                <dd className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </Container>
    </>
  );
}
