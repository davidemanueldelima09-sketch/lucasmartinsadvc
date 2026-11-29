import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, FileLock2, History, Layers3, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Container, Eyebrow, SectionTitle } from "@/components/site/section";
import { ProductPreview } from "@/components/site/product-preview";
import { AiPreview } from "@/components/site/ai-preview";
import { HeroStudio, type HeroSegment } from "@/components/site/hero-studio";
import { Counter, Magnetic, Marquee, Reveal, Stagger, StaggerItem, Tilt } from "@/components/site/motion";
import { HowItWorks } from "@/components/site/how-it-works";
import { Icon } from "@/components/app/icon";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: { absolute: "NEXORA — Gestão inteligente para pequenas e médias empresas" },
  description: "CRM, vendas, financeiro, estoque, compras, produção e IA em uma plataforma que se adapta ao segmento da sua empresa.",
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
      <HeroStudio segments={heroSegments} trialDays={trialDays || 14} />

      {/* PRODUTO REAL */}
      <section className="relative overflow-hidden bg-white pt-16 sm:pt-24">
        <Container className="relative">
          <Reveal className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <SectionTitle className="max-w-2xl">Um painel só. <span className="font-serif-accent text-[#ff168d]">Tudo</span> no lugar.</SectionTitle>
            <p className="max-w-sm text-[15px] leading-relaxed text-muted">Indicadores, vendas, caixa e estoque em uma tela — atualizados a cada pedido confirmado.</p>
          </Reveal>
          <Reveal y={60}>
            <Tilt max={4} className="mx-auto max-w-[1080px]">
              <ProductPreview />
            </Tilt>
          </Reveal>
        </Container>
        <div className="relative mt-16 border-y border-border bg-[#f3faff] py-6">
          <Marquee items={moduleNames} />
        </div>
      </section>

      {/* NÚMEROS REAIS DO PRODUTO */}
      <section className="border-b border-border">
        <Container className="grid grid-cols-2 lg:grid-cols-4">
          {[
            [segments?.length ?? 0, "segmentos com configuração própria"],
            [modules?.length ?? 0, "módulos que conversam entre si"],
            [5, "papéis de acesso com permissões por área"],
            [trialDays || 14, "dias para testar o plano Pro completo"],
          ].map(([v, l], i) => (
            <div key={l as string} className={`border-border py-10 pr-4 sm:py-14 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b lg:border-b-0" : ""} lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0 ${i % 2 === 1 ? "pl-5 lg:pl-8" : ""}`}>
              <p className="font-display text-[44px] font-semibold leading-none tracking-[-0.05em] sm:text-[64px]"><Counter value={v as number} /></p>
              <p className="mt-3 max-w-[14rem] text-[14px] leading-snug text-muted">{l as string}</p>
            </div>
          ))}
        </Container>
      </section>

      {/* BENTO */}
      <section className="relative py-24 sm:py-32">
        <div className="site-grid-light pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" aria-hidden />
        <Container className="relative">
          <Reveal>
            <Eyebrow>Tudo conectado</Eyebrow>
            <SectionTitle className="mt-5 max-w-3xl">
              Os dados de uma área alimentam a outra. <span className="font-serif-accent text-primary-ink">Sem planilha</span> no meio.
            </SectionTitle>
          </Reveal>

          <div className="mt-14 grid auto-rows-[minmax(230px,auto)] gap-3 md:grid-cols-6">
            {/* Fluxo */}
            <StaggerItem index={0} className="md:col-span-4"><article className="group relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em]">Um pedido, três áreas atualizadas.</h3>
              <p className="mt-2 max-w-md text-[14.5px] leading-relaxed text-muted">Ao confirmar a venda, o estoque baixa e a conta a receber nasce no financeiro — sem redigitar nada.</p>
              <div className="mt-10 flex items-center">
                {["Pedido confirmado", "Estoque", "Financeiro"].map((t, i) => (
                  <div key={t} className="flex flex-1 items-center last:flex-none">
                    <div className="rounded-2xl border border-border bg-background px-4 py-3 shadow-card">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-subtle">0{i + 1}</p>
                      <p className="mt-1 whitespace-nowrap text-[13.5px] font-medium">{t}</p>
                    </div>
                    {i < 2 && (
                      <div className="relative mx-2 h-px flex-1 bg-border-strong">
                        <span className="travel-dot absolute -top-[3px] size-[7px] rounded-full bg-primary shadow-[0_0_12px_2px_rgba(255,22,141,0.6)]" style={{ animationDelay: `${i * 1.3}s` }} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </article></StaggerItem>

            {/* Financeiro */}
            <StaggerItem index={1} className="md:col-span-2"><article className="relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em]">Financeiro e DRE</h3>
              <p className="mt-2 text-[14px] text-muted">Fluxo de caixa, contas e resultado por período.</p>
              <div className="mt-8 flex h-24 items-end gap-1.5" aria-hidden>
                {[40, 52, 47, 63, 58, 71, 66, 84].map((h, i) => (
                  <div key={i} className="flex h-full flex-1 items-end gap-[3px]">
                    <span className="w-1/2 rounded-t-[4px] bg-[var(--chart-1)]" style={{ height: `${h}%` }} />
                    <span className="w-1/2 rounded-t-[4px] bg-[var(--chart-2)]" style={{ height: `${h * 0.62}%` }} />
                  </div>
                ))}
              </div>
            </article></StaggerItem>

            {/* IA */}
            <StaggerItem index={2} className="md:col-span-2"><article className="relative h-full overflow-hidden rounded-3xl bg-[linear-gradient(160deg,#cbe8fb,#e4f4fe)] p-7 text-navy">
              <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[#4aa8e0] opacity-30 blur-[70px]" aria-hidden />
              <Sparkles className="relative size-5 text-[#1c6ea4]" />
              <h3 className="font-display relative mt-4 text-[20px] font-semibold tracking-[-0.03em]">NEXORA AI</h3>
              <p className="relative mt-3 rounded-2xl rounded-tl-sm border border-navy/12 bg-white/55 px-4 py-3 text-[13.5px] text-navy/85">“Quais clientes estão devendo?”</p>
              <p className="relative ml-6 mt-2 rounded-2xl rounded-tr-sm border border-[#4aa8e0]/40 bg-[#4aa8e0]/15 px-4 py-3 text-[13px] leading-snug text-navy/88">3 clientes somam <span className="font-semibold text-navy">R$ 6.140</span> em atraso. O maior é a Padaria Central.</p>
              <p className="relative mt-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-navy/55">Exemplo ilustrativo · somente leitura</p>
            </article></StaggerItem>

            {/* Estoque */}
            <StaggerItem index={3} className="md:col-span-2"><article className="relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em]">Estoque vivo</h3>
              <p className="mt-2 text-[14px] text-muted">Saldo por depósito e alerta de reposição.</p>
              <ul className="mt-6 space-y-2 text-[13px]" aria-hidden>
                {[["Café especial 1kg", "3 / mín. 5", true], ["Filtro de papel", "128", false], ["Xícara 180ml", "42", false]].map(([n, q, low]) => (
                  <li key={n as string} className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
                    <span className="flex items-center gap-2">{low ? <span className="size-1.5 rounded-full bg-[#ff168d] ring-2 ring-[#ff168d]/25" /> : <span className="size-1.5 rounded-full bg-success" />}{n as string}</span>
                    <span className="tabular text-muted">{q as string}</span>
                  </li>
                ))}
              </ul>
            </article></StaggerItem>

            {/* Subdomínio */}
            <StaggerItem index={4} className="md:col-span-2"><article className="relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em]">Um endereço por empresa</h3>
              <p className="mt-2 text-[14px] text-muted">Ambiente isolado, com a sua equipe e as suas regras.</p>
              <div className="mt-8 flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 font-mono text-[12.5px] shadow-card" aria-hidden>
                <Lock className="size-3.5 text-success" />
                <span><span className="text-primary-ink">aurora</span><span className="text-muted">.nexora.app</span></span>
              </div>
            </article></StaggerItem>
          </div>

          <Reveal className="mt-8 flex justify-center">
            <Link href="/funcionalidades" className="group inline-flex items-center gap-1.5 text-[14.5px] font-medium">
              Ver todos os módulos <ArrowUpRight className="size-4 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </Container>
      </section>

      {/* COMO FUNCIONA */}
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

      {/* IA */}
      <section className="site-sky-flat relative overflow-hidden pb-24 sm:pb-32">
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[720px] max-w-[150vw] -translate-x-1/2 rounded-full bg-[#4aa8e0] opacity-[0.16] blur-[140px]" aria-hidden />
        <Container className="relative grid items-center gap-14 border-t border-navy/10 pt-24 sm:pt-32 lg:grid-cols-2">
          <Reveal>
            <Eyebrow tone="purple">NEXORA AI</Eyebrow>
            <SectionTitle className="mt-5">
              Pergunte em português. <span className="font-serif-accent text-[#1c6ea4]">A resposta</span> vem dos seus números.
            </SectionTitle>
            <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-navy/70">
              O assistente consulta vendas, financeiro e estoque da sua empresa por ferramentas autorizadas — nunca executa SQL livre, nunca vê dados de outra empresa e não exclui nem paga nada sem você.
            </p>
            <ul className="mt-8 grid gap-3 text-[14.5px] text-navy/80 sm:grid-cols-2">
              {["Faturamento e resultado por período", "Clientes inadimplentes", "Produtos mais vendidos", "Itens para repor"].map((t) => (
                <li key={t} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[#1c6ea4]" />{t}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <Tilt max={6}><AiPreview /></Tilt>
          </Reveal>
        </Container>
      </section>

      {/* SEGMENTOS */}
      <section className="py-24 sm:py-32">
        <Container>
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow>Segmentos</Eyebrow>
              <SectionTitle className="mt-5 max-w-2xl">Uma plataforma. <span className="font-serif-accent text-primary-ink">Todos</span> os negócios.</SectionTitle>
            </div>
            <Link href="/segmentos" className="group inline-flex items-center gap-1.5 text-[14.5px] font-medium">
              Ver recomendações por segmento <ArrowUpRight className="size-4 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
          <Stagger className="mt-14 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" gap={0.04}>
            {[
              ...(segments ?? []).map((s) => (
                <Link key={s.code} href={`/segmentos#${s.code}`} className="group flex h-full items-center gap-3.5 rounded-2xl border border-border bg-surface px-4 py-4 transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-pop">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-foreground transition-colors group-hover:bg-[#ff168d] group-hover:text-white"><Icon name={s.icon} className="size-[18px]" /></span>
                  <span className="text-[14.5px] font-medium">{s.name}</span>
                </Link>
              )),
              <Link key="outro" href="/contato" className="flex h-full items-center gap-3.5 rounded-2xl border border-dashed border-border-strong px-4 py-4 text-[14.5px] text-muted hover:text-foreground">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-dashed border-border-strong"><Layers3 className="size-[18px]" /></span>
                Outro segmento? Fale conosco
              </Link>,
            ]}
          </Stagger>
        </Container>
      </section>

      {/* SEGURANÇA */}
      <section className="border-t border-border bg-[#f3faff] py-24 sm:py-32">
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.35fr]">
          <Reveal>
            <Eyebrow>Segurança</Eyebrow>
            <SectionTitle className="mt-5">Seus dados não se misturam com os de ninguém.</SectionTitle>
            <p className="mt-6 text-[16px] leading-relaxed text-muted">Cada empresa em seu espaço isolado. A proteção está no banco de dados, não só na tela.</p>
          </Reveal>
          <Stagger className="grid gap-3 sm:grid-cols-2" gap={0.06}>
            {SECURITY.map(({ icon: I, title, text }) => (
              <div key={title} className="h-full rounded-3xl border border-border bg-background p-7">
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft"><I className="size-[18px] text-primary-ink" /></span>
                <h3 className="font-display mt-5 text-[18px] font-semibold tracking-[-0.02em]">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* CTA */}
      <section className="site-sky relative overflow-hidden">
        <div className="site-grid absolute inset-0 [mask-image:radial-gradient(ellipse_60%_80%_at_50%_100%,black,transparent)]" aria-hidden />
        <div className="pointer-events-none absolute bottom-[-40%] left-1/2 h-[460px] w-[900px] max-w-[160vw] -translate-x-1/2 rounded-[50%] bg-[#ff168d] opacity-[0.12] blur-[140px]" aria-hidden />
        <Container className="relative flex flex-col items-center py-28 text-center sm:py-36">
          <Reveal>
            <h2 className="font-display text-hero-gradient text-balance text-[42px] font-semibold leading-[0.95] tracking-[-0.05em] sm:text-[80px]">
              Teste o NEXORA completo <span className="font-serif-accent pr-2 text-[#ff168d] [-webkit-text-fill-color:#ff168d]">por {trialDays || 14} dias.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-md text-[16px] text-navy/65">Sem cartão. Seus dados continuam seus se decidir não seguir.</p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Magnetic>
                <Link href="/cadastro" className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#ff168d] px-7 text-[15px] font-medium text-white shadow-[0_10px_40px_-10px_rgba(255,22,141,0.7)] transition-colors hover:bg-[#e60f7d]">
                  Criar conta grátis <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Magnetic>
              <Link href="/planos" className="inline-flex h-12 items-center rounded-full border border-navy/20 px-6 text-[15px] text-navy/88 hover:border-navy/35">Ver planos</Link>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
