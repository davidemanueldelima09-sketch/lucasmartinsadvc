import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, FileLock2, History, Layers3, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Container, Eyebrow, SectionTitle } from "@/components/site/section";
import { ProductPreview } from "@/components/site/product-preview";
import { AiPreview } from "@/components/site/ai-preview";
import { Hero3D } from "@/components/site/three/hero-3d";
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

function HeroWords({ text, offset = 0, className }: { text: string; offset?: number; className?: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className={`rise-word ${className ?? ""}`} style={{ animationDelay: `${(offset + i) * 70}ms` }}>
          {w}&nbsp;
        </span>
      ))}
    </>
  );
}

export default async function Home() {
  const supabase = await createClient();
  const [{ data: segments }, { data: modules }, { data: plans }] = await Promise.all([
    supabase.from("segments").select("code, name, icon").order("sort_order"),
    supabase.from("modules").select("name, is_core").order("sort_order"),
    supabase.from("plans").select("trial_days").order("rank"),
  ]);
  const moduleNames = (modules ?? []).filter((m) => !m.is_core).map((m) => m.name);
  const trialDays = Math.max(0, ...(plans ?? []).map((p) => p.trial_days));

  return (
    <>
      {/* HERO */}
      <section className="dark relative overflow-hidden bg-[#0b0b0d] text-white">
        <div className="site-grid absolute inset-0 [mask-image:radial-gradient(ellipse_80%_70%_at_70%_30%,black,transparent)]" aria-hidden />
        <div className="site-noise pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute right-[-10%] top-[8%] h-[520px] w-[620px] max-w-[120vw] animate-glow rounded-full bg-[#ff168d] opacity-[0.17] blur-[130px]" aria-hidden />
        <div className="pointer-events-none absolute bottom-[-20%] left-[-10%] h-[380px] w-[520px] rounded-full bg-[#852bde] opacity-[0.08] blur-[130px]" aria-hidden />

        <Container className="relative grid items-center gap-6 pb-10 pt-12 sm:pt-16 lg:grid-cols-[1.08fr_1fr] lg:gap-4 lg:pb-16 lg:pt-20">
          <div className="relative z-10">
            <Link href="/funcionalidades#ia" className="group inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.04] py-1 pl-1 pr-3.5 text-[12.5px] text-white/70 backdrop-blur transition-colors hover:border-white/25">
              <span className="rounded-full bg-[#ffe500] px-2 py-0.5 text-[11px] font-semibold text-[#0b0b0d]">Novo</span>
              NEXORA AI responde com os números da sua empresa
              <ArrowRight className="size-3.5 text-white/40 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <h1 className="font-display mt-8 text-[46px] font-semibold leading-[0.95] tracking-[-0.05em] sm:text-[78px] lg:text-[88px]">
              <HeroWords text="Toda a gestão" className="text-hero-gradient" />
              <br />
              <HeroWords text="da empresa," offset={3} className="text-hero-gradient" />
              <br />
              <HeroWords text="em um" offset={5} className="text-white/45" />
              <span className="rise-word font-serif-accent pr-2 text-[1.08em] text-[#ff168d]" style={{ animationDelay: "500ms" }}>só lugar.</span>
            </h1>
            <p className="rise-word mt-7 max-w-[34rem] text-pretty text-[17px] leading-relaxed text-white/60 sm:text-[19px]" style={{ animationDelay: "650ms" }}>
              CRM, vendas, financeiro, estoque, compras, produção e serviços conectados entre si — configurados para o segmento do seu negócio.
            </p>
            <div className="rise-word mt-10 flex flex-col gap-3 sm:flex-row sm:items-center" style={{ animationDelay: "780ms" }}>
              <Magnetic className="w-full sm:w-auto">
                <Link
                  href="/cadastro"
                  className="group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#ff168d] px-7 text-[15px] font-medium text-white shadow-[0_10px_40px_-10px_rgba(255,22,141,0.8),inset_0_1px_0_rgba(255,255,255,0.25)] transition-colors hover:bg-[#ff2d99]"
                >
                  Começar grátis por {trialDays || 14} dias
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Magnetic>
              <Link href="/funcionalidades" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[15px] text-white/85 transition-colors hover:border-white/30 hover:bg-white/[0.04]">
                Ver funcionalidades
              </Link>
            </div>
            <ul className="rise-word mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-white/50" style={{ animationDelay: "880ms" }}>
              {["Sem cartão de crédito", "Plano Pro completo na avaliação", "Cancele quando quiser"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check className="size-3.5 text-[#ff168d]" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="relative h-[340px] sm:h-[460px] lg:h-[600px]">
            <Hero3D />
          </div>
        </Container>

        <Container className="relative pb-6">
          <Reveal y={60}>
            <Tilt max={5} className="mx-auto max-w-[1080px]">
              <ProductPreview />
            </Tilt>
          </Reveal>
        </Container>

        <div className="relative border-t border-white/[0.06] py-7">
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
            <StaggerItem index={2} className="md:col-span-2"><article className="dark relative h-full overflow-hidden rounded-3xl bg-[#0b0b0d] p-7 text-white">
              <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[#852bde] opacity-30 blur-[70px]" aria-hidden />
              <Sparkles className="relative size-5 text-[#b77cf5]" />
              <h3 className="font-display relative mt-4 text-[20px] font-semibold tracking-[-0.03em]">NEXORA AI</h3>
              <p className="relative mt-3 rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.05] px-4 py-3 text-[13.5px] text-white/80">“Quais clientes estão devendo?”</p>
              <p className="relative ml-6 mt-2 rounded-2xl rounded-tr-sm border border-[#852bde]/40 bg-[#852bde]/15 px-4 py-3 text-[13px] leading-snug text-white/85">3 clientes somam <span className="font-semibold text-white">R$ 6.140</span> em atraso. O maior é a Padaria Central.</p>
              <p className="relative mt-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/35">Exemplo ilustrativo · somente leitura</p>
            </article></StaggerItem>

            {/* Estoque */}
            <StaggerItem index={3} className="md:col-span-2"><article className="relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7">
              <h3 className="font-display text-[20px] font-semibold tracking-[-0.03em]">Estoque vivo</h3>
              <p className="mt-2 text-[14px] text-muted">Saldo por depósito e alerta de reposição.</p>
              <ul className="mt-6 space-y-2 text-[13px]" aria-hidden>
                {[["Café especial 1kg", "3 / mín. 5", true], ["Filtro de papel", "128", false], ["Xícara 180ml", "42", false]].map(([n, q, low]) => (
                  <li key={n as string} className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
                    <span className="flex items-center gap-2">{low ? <span className="size-1.5 rounded-full bg-[#ffe500] ring-2 ring-[#ffe500]/30" /> : <span className="size-1.5 rounded-full bg-success" />}{n as string}</span>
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
      <section className="dark relative bg-[#0b0b0d] py-24 text-white sm:py-32">
        <div className="site-noise pointer-events-none absolute inset-0" aria-hidden />
        <Container className="relative">
          <Reveal>
            <Eyebrow tone="light">Como funciona</Eyebrow>
            <SectionTitle className="mt-5 max-w-3xl text-white">
              Pronto para operar em minutos, <span className="font-serif-accent text-[#ff168d]">do jeito</span> do seu segmento.
            </SectionTitle>
          </Reveal>
          <div className="mt-10 lg:mt-4">
            <HowItWorks />
          </div>
        </Container>
      </section>

      {/* IA */}
      <section className="dark relative overflow-hidden bg-[#0b0b0d] pb-24 text-white sm:pb-32">
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[720px] max-w-[150vw] -translate-x-1/2 rounded-full bg-[#852bde] opacity-[0.16] blur-[140px]" aria-hidden />
        <Container className="relative grid items-center gap-14 border-t border-white/[0.07] pt-24 sm:pt-32 lg:grid-cols-2">
          <Reveal>
            <Eyebrow tone="purple" className="!text-[#b77cf5]">NEXORA AI</Eyebrow>
            <SectionTitle className="mt-5 text-white">
              Pergunte em português. <span className="font-serif-accent text-[#c9a2f7]">A resposta</span> vem dos seus números.
            </SectionTitle>
            <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-white/60">
              O assistente consulta vendas, financeiro e estoque da sua empresa por ferramentas autorizadas — nunca executa SQL livre, nunca vê dados de outra empresa e não exclui nem paga nada sem você.
            </p>
            <ul className="mt-8 grid gap-3 text-[14.5px] text-white/75 sm:grid-cols-2">
              {["Faturamento e resultado por período", "Clientes inadimplentes", "Produtos mais vendidos", "Itens para repor"].map((t) => (
                <li key={t} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[#b77cf5]" />{t}</li>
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
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-foreground transition-colors group-hover:bg-[#0b0b0d] group-hover:text-white"><Icon name={s.icon} className="size-[18px]" /></span>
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
      <section className="border-t border-border bg-surface-2 py-24 sm:py-32">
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
      <section className="dark relative overflow-hidden bg-[#0b0b0d] text-white">
        <div className="site-grid absolute inset-0 [mask-image:radial-gradient(ellipse_60%_80%_at_50%_100%,black,transparent)]" aria-hidden />
        <div className="pointer-events-none absolute bottom-[-40%] left-1/2 h-[460px] w-[900px] max-w-[160vw] -translate-x-1/2 rounded-[50%] bg-[#ff168d] opacity-[0.2] blur-[140px]" aria-hidden />
        <Container className="relative flex flex-col items-center py-28 text-center sm:py-36">
          <Reveal>
            <h2 className="font-display text-hero-gradient text-balance text-[42px] font-semibold leading-[0.95] tracking-[-0.05em] sm:text-[80px]">
              Teste o NEXORA completo <span className="font-serif-accent pr-2 text-[#ff168d] [-webkit-text-fill-color:#ff168d]">por {trialDays || 14} dias.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-md text-[16px] text-white/55">Sem cartão. Seus dados continuam seus se decidir não seguir.</p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Magnetic>
                <Link href="/cadastro" className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-medium text-[#0b0b0d] transition-colors hover:bg-white/90">
                  Criar conta grátis <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Magnetic>
              <Link href="/planos" className="inline-flex h-12 items-center rounded-full border border-white/15 px-6 text-[15px] text-white/85 hover:border-white/30">Ver planos</Link>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
