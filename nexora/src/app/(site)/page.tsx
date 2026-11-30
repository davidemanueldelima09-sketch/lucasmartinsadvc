import Link from "next/link";
import { ArrowRight, ArrowUpRight, FileLock2, History, Lock, ShieldCheck } from "lucide-react";
import { Container, Eyebrow, SectionTitle } from "@/components/site/section";
import { HeroStudio, type HeroSegment } from "@/components/site/hero-studio";
import { HeroFilm, ZoomSection } from "@/components/site/hero-film";
import { Counter, Magnetic, Reveal, Stagger, StaggerItem } from "@/components/site/motion";
import { ParallaxBlob, VelocityMarquee } from "@/components/site/site-effects";
import { CyclingDomain, FlowSteps, GrowBars } from "@/components/site/bento-motion";
import { HowItWorks } from "@/components/site/how-it-works";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: { absolute: "NEXORA — Gestão inteligente para pequenas e médias empresas" },
  description: "CRM, vendas, financeiro, estoque, compras, produção e serviços em uma plataforma que se adapta ao segmento da sua empresa.",
  alternates: { canonical: "/" },
};

const SECURITY = [
  { icon: Lock, title: "Isolamento por empresa", text: "Cada linha do banco pertence a uma empresa e é protegida por políticas de acesso no próprio PostgreSQL." },
  { icon: ShieldCheck, title: "Papéis e permissões", text: "Proprietário, administrador, gestor, colaborador e leitura — com permissões por área." },
  { icon: History, title: "Trilha de auditoria", text: "Toda criação, alteração e exclusão fica registrada com autor, data e o que mudou." },
  { icon: FileLock2, title: "LGPD", text: "Exportação dos seus dados e exclusão da conta direto nas configurações, com retenção configurável." },
];

export default async function Home() {
  const supabase = await createClient();
  const [{ data: segments }, { data: modules }, { data: plans }, { data: recs }] = await Promise.all([
    supabase.from("segments").select("code, name, icon").order("sort_order"),
    supabase.from("modules").select("name, is_core").order("sort_order"),
    supabase.from("plans").select("trial_days").order("rank"),
    supabase.from("segment_module_recommendations").select("level, segments(code), modules(name, sort_order)").in("level", ["essential", "recommended"]),
  ]);
  const moduleNames = (modules ?? []).filter((m) => !m.is_core).map((m) => m.name);
  const trialDays = Math.max(0, ...(plans ?? []).map((p) => p.trial_days));
  const heroSegments: HeroSegment[] = (segments ?? []).map((s) => {
    const mine = (recs ?? [])
      .filter((r) => r.segments?.code === s.code && r.modules)
      .sort((a, b) => (a.modules?.sort_order ?? 0) - (b.modules?.sort_order ?? 0));
    return {
      ...s,
      essential: mine.filter((r) => r.level === "essential").map((r) => r.modules!.name),
      recommended: mine.filter((r) => r.level === "recommended").map((r) => r.modules!.name),
    };
  });

  return (
    <>
      <HeroFilm trialDays={trialDays || 7} />

      <div className="relative border-y border-border bg-[#f3faff] py-6">
        <VelocityMarquee items={moduleNames} />
        <VelocityMarquee items={moduleNames.slice().reverse()} baseVelocity={2.2} className="mt-3 opacity-70" />
      </div>

      {/* NÚMEROS REAIS DO PRODUTO */}
      <section className="border-b border-border">
        <Container className="grid grid-cols-2 lg:grid-cols-4">
          {[
            [segments?.length ?? 0, "segmentos com configuração própria"],
            [modules?.length ?? 0, "módulos que conversam entre si"],
            [5, "papéis de acesso com permissões por área"],
            [trialDays || 7, "dias de teste grátis, sem cartão"],
          ].map(([v, l], i) => (
            <div key={l as string} className={`border-border py-10 pr-4 sm:py-14 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b lg:border-b-0" : ""} lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0 ${i % 2 === 1 ? "pl-5 lg:pl-8" : ""}`}>
              <p className="font-display text-[44px] font-semibold leading-none tracking-[-0.05em] sm:text-[64px]"><Counter value={v as number} /></p>
              <p className="mt-3 max-w-[14rem] text-[14px] leading-snug text-muted">{l as string}</p>
            </div>
          ))}
        </Container>
      </section>

      {/* BENTO */}
      <ZoomSection>
      <section className="relative overflow-hidden py-24 sm:py-32">
        <ParallaxBlob className="-left-32 top-20 size-[420px]" color="#4aa8e0" speed={0.35} />
        <ParallaxBlob className="-right-24 bottom-10 size-[380px]" speed={0.5} />
        <div className="site-grid-light pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" aria-hidden />
        <Container className="relative">
          <Reveal>
            <Eyebrow>Tudo conectado</Eyebrow>
            <SectionTitle className="mt-5 max-w-3xl">
              Os dados de uma área alimentam a outra. <span className="font-serif-accent text-primary-ink">Sem planilha</span> no meio.
            </SectionTitle>
          </Reveal>

          <div className="mt-14 grid auto-rows-[minmax(230px,auto)] grid-cols-1 gap-3 md:grid-cols-6">
            {/* Fluxo */}
            <StaggerItem index={0} className="md:col-span-4"><article className="bento-card spotlight group relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em]">Um pedido, três áreas atualizadas.</h3>
              <p className="mt-2 max-w-md text-[14.5px] leading-relaxed text-muted">Ao confirmar a venda, o estoque baixa e a conta a receber nasce no financeiro — sem redigitar nada.</p>
              <FlowSteps steps={["Pedido confirmado", "Estoque", "Financeiro"]} />
            </article></StaggerItem>

            {/* Financeiro */}
            <StaggerItem index={1} className="md:col-span-2"><article className="bento-card spotlight relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em]">Financeiro e DRE</h3>
              <p className="mt-2 text-[14px] text-muted">Fluxo de caixa, contas e resultado por período.</p>
              <GrowBars data={[40, 52, 47, 63, 58, 71, 66, 84]} />
            </article></StaggerItem>


            {/* Estoque */}
            <StaggerItem index={2} className="md:col-span-3"><article className="bento-card spotlight relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em]">Estoque vivo</h3>
              <p className="mt-2 text-[14px] text-muted">Saldo por depósito e alerta de reposição.</p>
              <ul className="mt-6 space-y-2 text-[13px]" aria-hidden>
                {[["Café especial 1kg", "3 / mín. 5", true], ["Filtro de papel", "128", false], ["Xícara 180ml", "42", false]].map(([n, q, low]) => (
                  <li key={n as string} className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
                    <span className="flex items-center gap-2">{low ? <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#ff168d] opacity-60" /><span className="relative size-2 rounded-full bg-[#ff168d]" /></span> : <span className="size-1.5 rounded-full bg-success" />}{n as string}</span>
                    <span className={low ? "tabular font-medium text-primary-ink" : "tabular text-muted"}>{q as string}</span>
                  </li>
                ))}
              </ul>
            </article></StaggerItem>

            {/* Subdomínio */}
            <StaggerItem index={3} className="md:col-span-3"><article className="bento-card spotlight relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em]">Um endereço por empresa</h3>
              <p className="mt-2 text-[14px] text-muted">Ambiente isolado, com a sua equipe e as suas regras.</p>
              <CyclingDomain />
            </article></StaggerItem>
          </div>

          <Reveal className="mt-8 flex justify-center">
            <Link href="/funcionalidades" className="group inline-flex items-center gap-1.5 text-[14.5px] font-medium">
              Ver todos os módulos <ArrowUpRight className="size-4 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </Container>
      </section>
      </ZoomSection>

      {/* SOB MEDIDA */}
      <ZoomSection>
        <HeroStudio segments={heroSegments} trialDays={trialDays || 7} />
      </ZoomSection>

      {/* COMO FUNCIONA */}
      <ZoomSection>
      <section className="relative bg-white py-24 sm:py-32">
        <div className="site-noise pointer-events-none absolute inset-0" aria-hidden />
        <Container className="relative">
          <Reveal>
            <Eyebrow>Como funciona</Eyebrow>
            <SectionTitle className="mt-5 max-w-3xl">
              Pronto para operar em minutos, <span className="font-serif-accent text-[#ff168d]">do jeito</span> do seu segmento.
            </SectionTitle>
          </Reveal>
          <div className="mt-10 lg:mt-4">
            <HowItWorks />
          </div>
        </Container>
      </section>
      </ZoomSection>



      {/* SEGURANÇA */}
      <ZoomSection>
      <section className="relative overflow-hidden border-t border-border bg-[#f3faff] py-24 sm:py-32">
        <ParallaxBlob className="-right-40 top-0 size-[460px]" color="#4aa8e0" speed={0.4} />
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.35fr]">
          <Reveal>
            <Eyebrow>Segurança</Eyebrow>
            <SectionTitle className="mt-5">Seus dados não se misturam com os de ninguém.</SectionTitle>
            <p className="mt-6 text-[16px] leading-relaxed text-muted">Cada empresa em seu espaço isolado. A proteção está no banco de dados, não só na tela.</p>
          </Reveal>
          <Stagger className="grid gap-3 sm:grid-cols-2" gap={0.06}>
            {SECURITY.map(({ icon: I, title, text }) => (
              <div key={title} className="spotlight bento-card group relative h-full overflow-hidden rounded-3xl border border-border bg-background p-7">
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"><I className="size-[18px] text-primary-ink" /></span>
                <h3 className="font-display mt-5 text-[18px] font-semibold tracking-[-0.02em]">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </Stagger>
        </Container>
      </section>
      </ZoomSection>

      {/* CTA */}
      <ZoomSection>
      <section className="site-sky relative overflow-hidden">
        <div className="site-grid absolute inset-0 [mask-image:radial-gradient(ellipse_60%_80%_at_50%_100%,black,transparent)]" aria-hidden />
        <div className="pointer-events-none absolute bottom-[-40%] left-1/2 h-[460px] w-[900px] max-w-[160vw] -translate-x-1/2 rounded-[50%] bg-[#ff168d] opacity-[0.12] blur-[140px]" aria-hidden />
        <ParallaxBlob className="left-[8%] top-10 size-[300px]" color="#4aa8e0" speed={0.6} />
        <ParallaxBlob className="right-[6%] top-1/3 size-[260px]" speed={0.8} />
        <Container className="relative flex flex-col items-center py-28 text-center sm:py-36">
          <Reveal>
            <h2 className="font-display text-shimmer text-balance text-[42px] font-bold leading-[0.95] tracking-[-0.045em] sm:text-[80px]">
              Teste o NEXORA <span className="font-serif-accent pr-2 text-[#ff168d] [-webkit-text-fill-color:#ff168d]">grátis.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-md text-[16px] text-navy/65">Até {trialDays || 7} dias sem cartão — ou assine já. Seus dados continuam seus se decidir não seguir.</p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Magnetic>
                <Link href="/cadastro" className="btn-shine group inline-flex h-12 items-center gap-2 rounded-full bg-[#ff168d] px-7 text-[15px] font-medium text-white shadow-[0_10px_40px_-10px_rgba(255,22,141,0.7)] transition-colors hover:bg-[#e60f7d]">
                  Criar conta grátis <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Magnetic>
              <Link href="/planos" className="inline-flex h-12 items-center rounded-full border border-navy/20 px-6 text-[15px] text-navy/88 hover:border-navy/35">Ver planos</Link>
            </div>
          </Reveal>
        </Container>
      </section>
      </ZoomSection>
    </>
  );
}
