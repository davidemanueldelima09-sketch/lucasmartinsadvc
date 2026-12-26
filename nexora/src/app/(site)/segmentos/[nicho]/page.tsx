import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container, PageIntro } from "@/components/site/section";
import { Icon } from "@/components/app/icon";
import { NICHES, NICHE_GROUPS, getNiche, stepText } from "@/lib/niches";

const PLAN_NAME = { start: "Start", pro: "Pro", business: "Business" } as const;

export function generateStaticParams() {
  return NICHES.map((n) => ({ nicho: n.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ nicho: string }> }) {
  const n = getNiche((await params).nicho);
  if (!n) return {};
  return {
    title: `Sistema de gestão para ${n.name.toLowerCase()}`,
    description: n.tagline,
    alternates: { canonical: `/segmentos/${n.slug}` },
    openGraph: { title: `NEXORA para ${n.name.toLowerCase()}`, description: n.tagline, url: `/segmentos/${n.slug}` },
  };
}

export default async function NichePage({ params }: { params: Promise<{ nicho: string }> }) {
  const n = getNiche((await params).nicho);
  if (!n) notFound();
  const related = NICHES.filter((o) => o.group === n.group && o.slug !== n.slug).slice(0, 4);

  return (
    <>
      <PageIntro eyebrow={NICHE_GROUPS[n.group]} title={<>NEXORA para {n.name.toLowerCase()}</>} description={n.tagline}>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg"><Link href={`/cadastro?plano=${n.plan}&ciclo=mensal`}>Testar grátis <ArrowRight /></Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/planos">Ver planos</Link></Button>
        </div>
      </PageIntro>

      <Container className="grid gap-12 py-16 lg:grid-cols-[1fr_1.4fr]">
        <section>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">O que trava o dia a dia</h2>
          <ul className="mt-5 space-y-3">
            {n.pains.map((p) => (
              <li key={p} className="rounded-xl border border-border bg-surface px-4 py-3 text-[14.5px] text-muted">{p}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Como a NEXORA ajuda o seu {n.business}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {n.how.map((h) => (
              <article key={h.title} className="rounded-xl border border-border bg-background p-5">
                <span className="grid size-9 place-items-center rounded-lg bg-primary text-white"><Check className="size-4" /></span>
                <h3 className="mt-3 text-[15.5px] font-semibold">{h.title}</h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{h.text}</p>
              </article>
            ))}
          </div>
        </section>
      </Container>

      <section className="site-sky-flat">
        <Container className="grid gap-10 py-16 lg:grid-cols-2">
          <div>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Um painel feito para {n.name.toLowerCase()}</h2>
            <p className="mt-2 text-[14.5px] text-navy/70">
              Ao criar a conta você escolhe “{n.name}”. O painel passa a falar a sua língua
              ({n.vocab.customers.toLowerCase()}, {n.vocab.orders.toLowerCase()}{n.vocab.appointments ? `, ${n.vocab.appointments.toLowerCase()}` : ""}) e mostra os atalhos que você mais usa:
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {n.actions.map((a) => <span key={a.label} className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-navy">{a.label}</span>)}
            </div>
          </div>
          <div>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Primeiros passos</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-[14.5px] text-navy/80">
              {n.firstSteps.map(stepText).map((s) => <li key={s}>{s}</li>)}
            </ol>
            <p className="mt-5 text-[13.5px] text-navy/70">Plano sugerido: <strong className="text-navy">{PLAN_NAME[n.plan]}</strong>, com teste grátis.</p>
          </div>
        </Container>
      </section>

      {related.length > 0 && (
        <Container className="py-14">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">Também atendemos</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {related.map((o) => (
              <Link key={o.slug} href={`/segmentos/${o.slug}`} className="inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-2 text-[13.5px] hover:border-border-strong">
                <Icon name={o.icon} className="size-4" /> {o.name}
              </Link>
            ))}
            <Link href="/segmentos" className="inline-flex items-center gap-1 px-2 py-2 text-[13.5px] font-medium text-primary-ink">Todos os nichos <ArrowRight className="size-4" /></Link>
          </div>
        </Container>
      )}
    </>
  );
}
