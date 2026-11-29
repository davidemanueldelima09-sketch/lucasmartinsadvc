"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useTime, useTransform } from "motion/react";
import {
  BookOpen, CalendarHeart, Car, Check, FileSpreadsheet, GraduationCap, HardHat, Mail, MessageCircle, NotebookPen, Route,
  Scissors, ShieldCheck, Sparkles, Stethoscope, Store, Utensils, Briefcase, Factory, X,
} from "lucide-react";
import { ProductReel, SCENES } from "@/components/site/product-reel";
import timeline from "./timeline.json";
import { cn } from "@/lib/utils/cn";

/**
 * Vídeo explicativo (motion graphics) do NEXORA — composição 1920×1080, 90 s.
 * Renderizado quadro a quadro por scripts/render-video.mjs (relógio controlado pelo Playwright).
 * Abra /estudio/video com NEXORA_STUDIO=1 para assistir no navegador.
 */
export const VIDEO_W = 1920;
export const VIDEO_H = 1080;
export const VIDEO_SECONDS = (timeline as { total: number }).total;
const EASE = [0.22, 1, 0.36, 1] as const;
const NAVY = "#0f2942";
const PINK = "#ff168d";

type Feature = { reel: string; title: string; text: string; chips: string[] };
const FEATURES: Feature[] = [
  { reel: "painel", title: "Visão geral em tempo real", text: "Faturamento, despesas, contas a receber e saldo assim que você abre o sistema.", chips: ["Indicadores do mês", "Gráfico de 12 meses", "Alertas do dia"] },
  { reel: "funil", title: "CRM e funil de vendas", text: "Acompanhe cada oportunidade e arraste entre as etapas até fechar o negócio.", chips: ["Clientes e contatos", "Histórico de conversas", "WhatsApp em 1 clique"] },
  { reel: "vendas", title: "Orçamentos viram pedidos", text: "Cliente aprovou? Em um clique o orçamento vira pedido. Ao confirmar, o estoque baixa e a conta a receber é criada.", chips: ["Orçamentos", "Pedidos", "Contratos"] },
  { reel: "financeiro", title: "Financeiro e DRE", text: "Contas a pagar e a receber, fluxo de caixa e o resultado real do mês.", chips: ["Lançamentos", "Centros de custo", "DRE gerencial"] },
  { reel: "estoque", title: "Estoque e compras", text: "Saldo por depósito, transferências, inventário e entrada automática ao receber compras.", chips: ["Vários depósitos", "Alerta de reposição", "Movimentações"] },
  { reel: "producao", title: "Produção", text: "Ordens de produção com ficha técnica, consumo de insumos e custo por unidade.", chips: ["Fichas técnicas", "Consumo de insumos", "Custo real"] },
  { reel: "agenda", title: "Serviços e agenda", text: "Ordens de serviço organizadas na semana de cada técnico.", chips: ["Ordens de serviço", "Agenda semanal", "Histórico do cliente"] },
  { reel: "equipe", title: "Equipe, tarefas e metas", text: "Distribua tarefas, acompanhe metas e organize colaboradores e departamentos.", chips: ["Tarefas", "Metas", "Colaboradores"] },
  { reel: "relatorios", title: "Relatórios prontos", text: "Vendas, clientes, produtos e financeiro em segundos — exporte para Excel ou PDF.", chips: ["Excel", "PDF", "Filtros por período"] },
  { reel: "seguranca", title: "Segurança e LGPD", text: "Dados isolados por empresa, 5 papéis de acesso, auditoria de tudo e exportação LGPD.", chips: ["Auditoria", "Papéis e permissões", "Várias empresas"] },
];

// Linha do tempo gerada a partir da duração real das falas (scripts/build-video-timeline.mjs)
type TL = { total: number; sections: { key: string; start: number; dur: number; voiceAt: number; voiceDur: number | null; text: string }[] };
const TIMELINE = timeline as TL;
type Section = "intro" | "problem" | "solution" | "features" | "segments" | "plans" | "cta";
function sectionAt(t: number) {
  const list = TIMELINE.sections;
  let cur = list[0];
  for (const s of list) if (t >= s.start) cur = s;
  const isFeature = /^f\d+$/.test(cur.key);
  return { cur, section: (isFeature ? "features" : cur.key) as Section, feat: isFeature ? Number(cur.key.slice(1)) - 1 : 0 };
}

// ---------------------------------------------------------------------------
// peças visuais
// ---------------------------------------------------------------------------
function Backdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: "linear-gradient(180deg,#cbe8fb 0%,#e4f4fe 55%,#f3faff 100%)" }}>
      <div className="site-dots absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,black,transparent)]" />
      <motion.div className="absolute -left-40 -top-40 size-[900px] rounded-full opacity-40 blur-[120px]" style={{ background: "radial-gradient(circle,#4aa8e0,transparent 70%)" }}
        animate={{ x: [0, 160, 0], y: [0, 80, 0] }} transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute -bottom-60 -right-40 size-[900px] rounded-full opacity-30 blur-[120px]" style={{ background: `radial-gradient(circle,${PINK},transparent 70%)` }}
        animate={{ x: [0, -140, 0], y: [0, -60, 0] }} transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }} />
      <div className="site-noise absolute inset-0" />
    </div>
  );
}

function LogoMark({ size = 160, draw = true }: { size?: number; draw?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size}>
      <motion.rect width="32" height="32" rx="8" fill={NAVY} initial={draw ? { scale: 0.6, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7, ease: EASE }} style={{ transformOrigin: "16px 16px" }} />
      <motion.path d="M9.5 22.5V9.5l13 13V9.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
        initial={draw ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1], delay: 0.4 }} />
      <motion.circle cx="22.5" cy="9.5" r="2.6" fill={PINK} initial={draw ? { y: -14, scale: 0 } : false} animate={{ y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 12, delay: 1.4 }} />
    </svg>
  );
}

function Words({ text, delay = 0, className, stagger = 0.08 }: { text: string; delay?: number; className?: string; stagger?: number }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span className="inline-block" initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.8, ease: EASE, delay: delay + i * stagger }}>
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function CountUp({ to, delay = 0 }: { to: number; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = animate(0, to, { duration: 1.4, delay, ease: EASE, onUpdate: (v) => (el.textContent = String(Math.round(v))) });
    return () => c.stop();
  }, [to, delay]);
  return <span ref={ref}>0</span>;
}

const sectionMotion = {
  initial: { opacity: 0, scale: 0.92, filter: "blur(14px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.9, ease: EASE } },
  exit: { opacity: 0, scale: 1.12, filter: "blur(14px)", transition: { duration: 0.6, ease: [0.4, 0, 1, 1] as const } },
};

// ---------------------------------------------------------------------------
// cenas
// ---------------------------------------------------------------------------
function Intro() {
  return (
    <motion.div {...sectionMotion} className="absolute inset-0 flex flex-col items-center justify-center">
      {[0, 1, 2].map((k) => (
        <motion.span key={k} className="absolute left-1/2 top-[300px] size-[220px] -translate-x-1/2 rounded-full border-2 border-[#ff168d]/40"
          initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: [0.6, 3.2], opacity: [0, 0.7, 0] }} transition={{ duration: 3.2, delay: 0.6 + k * 0.9, repeat: Infinity, repeatDelay: 0.5, ease: "easeOut" }} />
      ))}
      <motion.div animate={{ rotate: [0, -4, 4, 0], y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 2 }}><LogoMark size={190} /></motion.div>
      <div className="font-display relative mt-12 flex overflow-hidden text-[150px] font-bold leading-none tracking-[0.06em] text-navy">
        <motion.span className="pointer-events-none absolute inset-y-0 z-10 w-40 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.85),transparent)]" initial={{ x: -300 }} animate={{ x: 1100 }} transition={{ duration: 1.4, delay: 2.6, ease: "easeInOut" }} />
        {"NEXORA".split("").map((c, i) => (
          <span key={i} className="inline-block overflow-hidden">
            <motion.span className="inline-block" initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.9, ease: EASE, delay: 1.7 + i * 0.07 }}>{c}</motion.span>
          </span>
        ))}
      </div>
      <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 2.6 }} className="mt-8 text-[40px] text-navy/70">
        Gestão inteligente para <span className="font-serif-accent text-[1.15em] text-[#ff168d]">pequenas e médias empresas.</span>
      </motion.p>
      <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, ease: EASE, delay: 3 }} className="mt-12 h-1.5 w-[420px] origin-left rounded-full" style={{ background: `linear-gradient(90deg,#4aa8e0,${PINK})` }} />
    </motion.div>
  );
}

const CHAOS = [
  { icon: FileSpreadsheet, t: "vendas_FINAL_v3.xlsx", s: "Planilha desatualizada", x: -620, y: -250, r: -8 },
  { icon: NotebookPen, t: "Caderno do estoque", s: "Contagem à mão", x: 520, y: -280, r: 7 },
  { icon: MessageCircle, t: "238 mensagens", s: "Pedidos perdidos no WhatsApp", x: -680, y: 140, r: 5 },
  { icon: Mail, t: "Boletos no e-mail", s: "Quem já pagou?", x: 600, y: 170, r: -6 },
  { icon: BookOpen, t: "3 sistemas diferentes", s: "Que não conversam", x: -40, y: 300, r: 3 },
];
type ProblemPhase = "chaos" | "crossed" | "question";
function Problem({ phase }: { phase: ProblemPhase }) {
  const gone = phase === "question";
  return (
    <motion.div {...sectionMotion} className="absolute inset-0 flex items-center justify-center">
      {CHAOS.map((c, i) => (
        <motion.div key={c.t} className="absolute flex w-[460px] items-center gap-5 rounded-3xl bg-white p-6 shadow-[0_40px_80px_-30px_rgba(15,41,66,0.45)]"
          initial={{ x: c.x * 1.8, y: c.y * 1.8, rotate: c.r * 3, opacity: 0 }}
          animate={gone ? { x: 0, y: 0, rotate: 0, opacity: 0, scale: 0.3 } : { x: c.x, y: c.y, rotate: c.r, opacity: 1, scale: 1 }}
          transition={gone ? { duration: 0.7, ease: [0.4, 0, 1, 1], delay: i * 0.05 } : { duration: 1, ease: EASE, delay: 0.2 + i * 0.22 }}>
          <span className="grid size-16 place-items-center rounded-2xl bg-[#fff0f7] text-[#c20068]"><c.icon className="size-8" /></span>
          <span><span className="block text-[28px] font-semibold text-navy">{c.t}</span><span className="block text-[22px] text-navy/60">{c.s}</span></span>
          <motion.span className="absolute right-5 top-5 grid size-9 place-items-center rounded-full bg-[#ff168d] text-white" initial={{ scale: 0 }}
            animate={{ scale: phase === "crossed" ? 1 : 0 }} transition={{ type: "spring", stiffness: 400, damping: 14, delay: phase === "crossed" ? i * 0.12 : 0 }}>
            <X className="size-5" />
          </motion.span>
        </motion.div>
      ))}
      <AnimatePresence mode="wait">
        {!gone ? (
          <motion.div key="q1" className="relative z-10 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.4 } }}>
            <p className="font-display text-[96px] font-bold leading-[1] tracking-[-0.04em] text-navy"><Words text="Sua empresa hoje" delay={0.2} /></p>
            <p className="mt-4 text-[38px] text-navy/60"><Words text="é assim?" delay={0.7} /></p>
          </motion.div>
        ) : (
          <motion.div key="q2" className="relative z-10 text-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }}>
            <p className="font-display text-[104px] font-bold leading-[1] tracking-[-0.045em] text-navy">E se estivesse tudo</p>
            <p className="font-serif-accent text-[124px] leading-[1.1] text-[#ff168d]">em um só lugar?</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Solution() {
  return (
    <motion.div {...sectionMotion} className="absolute inset-0 flex flex-col items-center">
      <div className="mt-[90px] flex items-center gap-6">
        <LogoMark size={92} />
        <p className="font-display text-[88px] font-bold tracking-[-0.04em] text-navy"><Words text="Conheça o NEXORA." delay={0.2} /></p>
      </div>
      <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8, ease: EASE }} className="mt-3 text-[34px] text-navy/65">
        Um sistema que conecta vendas, estoque, financeiro e equipe.
      </motion.p>
      <div className="mt-14 [perspective:2000px]">
        <motion.div initial={{ y: 500, rotateX: 38, scale: 0.86 }} animate={{ y: 0, rotateX: [38, 14, 0], scale: [0.86, 0.95, 1.02] }} transition={{ duration: 5.2, ease: EASE, delay: 0.6, times: [0, 0.4, 1] }}
          className="w-[1180px] overflow-hidden rounded-[24px] bg-white/70 p-2 shadow-[0_80px_160px_-40px_rgba(15,41,66,0.6)]">
          <ProductReel sceneIndex={0} captions={false} />
        </motion.div>
      </div>
      {["CRM", "Vendas", "Financeiro", "Estoque", "Compras", "Produção", "Serviços", "Equipe"].map((m, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <motion.span key={m} className="absolute left-1/2 top-[58%] z-20 rounded-full bg-white px-6 py-2.5 text-[24px] font-semibold text-navy shadow-[0_16px_40px_-16px_rgba(15,41,66,0.55)]"
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 1], scale: 1, x: [0, Math.cos(a) * 760, Math.cos(a + 0.6) * 780], y: [0, Math.sin(a) * 330, Math.sin(a + 0.6) * 340] }}
            transition={{ duration: 5, delay: 1.4 + i * 0.08, ease: EASE, times: [0, 0.35, 1] }}>
            <span className="mr-2 inline-block size-2.5 rounded-full bg-[#ff168d] align-middle" />{m}
          </motion.span>
        );
      })}
    </motion.div>
  );
}

function Features({ idx }: { idx: number }) {
  const f = FEATURES[idx];
  const reelIndex = SCENES.findIndex((s) => s.key === f.reel);
  return (
    <motion.div {...sectionMotion} className="absolute inset-0">
      <AnimatePresence mode="popLayout">
        <motion.span key={`n${idx}`} className="font-display pointer-events-none absolute -left-10 top-[60px] text-[520px] font-bold leading-none text-transparent [-webkit-text-stroke:3px_rgba(15,41,66,0.07)]"
          initial={{ opacity: 0, x: -120 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 120 }} transition={{ duration: 1.2, ease: EASE }}>
          {String(idx + 1).padStart(2, "0")}
        </motion.span>
      </AnimatePresence>
      {/* texto */}
      <div className="absolute left-[110px] top-0 flex h-full w-[640px] flex-col justify-center pb-24">
        <AnimatePresence mode="wait">
          <motion.div key={idx} initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -40, filter: "blur(8px)", transition: { duration: 0.35 } }}>
            <motion.p initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }} className="flex items-center gap-4 font-mono text-[24px] tracking-[0.2em] text-[#c20068]">
              <span className="h-[3px] w-14 rounded-full bg-[#ff168d]" />{String(idx + 1).padStart(2, "0")} / {FEATURES.length}
            </motion.p>
            <h2 className="font-display mt-6 text-[78px] font-bold leading-[1] tracking-[-0.045em] text-navy"><Words text={f.title} delay={0.1} stagger={0.06} /></h2>
            <motion.span className="mt-5 block h-[6px] w-40 origin-left rounded-full bg-[linear-gradient(90deg,#4aa8e0,#ff168d)]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, delay: 0.45, ease: EASE }} />
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.5 }} className="mt-7 text-[32px] leading-[1.4] text-navy/70">{f.text}</motion.p>
            <div className="mt-10 flex flex-wrap gap-3">
              {f.chips.map((c, i) => (
                <motion.span key={c} initial={{ opacity: 0, scale: 0.6, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 320, damping: 20, delay: 0.9 + i * 0.12 }}
                  className="inline-flex items-center gap-2.5 rounded-full bg-white px-6 py-3 text-[24px] font-medium text-navy shadow-[0_14px_30px_-16px_rgba(15,41,66,0.5)]">
                  <span className="grid size-7 place-items-center rounded-full bg-[#ff168d] text-white"><Check className="size-4" /></span>{c}
                </motion.span>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      {/* tela */}
      <div className="absolute right-[70px] top-1/2 -translate-y-1/2 [perspective:2200px]">
        <motion.div animate={{ rotateY: idx % 2 ? -7 : -11, rotateX: idx % 2 ? 4 : 2, y: idx % 2 ? -8 : 8 }} transition={{ duration: 4.5, ease: "easeInOut" }}
          className="w-[1040px] overflow-hidden rounded-[22px] bg-white/70 p-2 shadow-[0_70px_140px_-40px_rgba(15,41,66,0.55)]">
          <ProductReel sceneIndex={reelIndex} captions={false} />
        </motion.div>
      </div>
      {/* trilha de módulos */}
      <div className="absolute left-[110px] top-[120px] flex gap-2">
        {FEATURES.map((_, k) => (
          <span key={k} className={cn("h-2 rounded-full transition-all duration-500", k === idx ? "w-16 bg-[#ff168d]" : k < idx ? "w-6 bg-navy/40" : "w-6 bg-navy/15")} />
        ))}
      </div>
    </motion.div>
  );
}

const SEGS = [[Store, "Comércio e varejo"], [Briefcase, "Prestadores de serviços"], [Factory, "Indústria"], [Stethoscope, "Clínicas e saúde"], [Scissors, "Salões e beleza"], [Utensils, "Restaurantes"], [Car, "Oficinas"], [HardHat, "Construção"], [GraduationCap, "Educação"], [CalendarHeart, "Eventos"], [Route, "Transporte e logística"]] as const;
function Segments() {
  return (
    <motion.div {...sectionMotion} className="absolute inset-0 flex flex-col items-center justify-center">
      <p className="font-mono text-[24px] uppercase tracking-[0.22em] text-[#c20068]">Sob medida</p>
      <h2 className="font-display mt-5 text-center text-[92px] font-bold leading-[1] tracking-[-0.045em] text-navy">
        <Words text="Pronto para o" delay={0.1} /> <span className="font-serif-accent text-[#ff168d]"><Words text="seu segmento." delay={0.4} /></span>
      </h2>
      <div className="mt-16 grid w-[1500px] grid-cols-4 gap-5">
        {SEGS.map(([I, n], i) => (
          <motion.div key={n} initial={{ opacity: 0, y: 40, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 240, damping: 20, delay: 0.7 + i * 0.09 }}
            className="flex items-center gap-4 rounded-3xl bg-white px-7 py-6 shadow-[0_24px_50px_-28px_rgba(15,41,66,0.5)]">
            <span className="grid size-14 place-items-center rounded-2xl bg-[#e4f4fe] text-[#1c6ea4]"><I className="size-7" /></span>
            <span className="text-[26px] font-semibold text-navy">{n}</span>
          </motion.div>
        ))}
        <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.8, type: "spring" }} className="flex items-center gap-3 rounded-3xl bg-[#ff168d] px-7 py-6 text-[24px] font-semibold text-white">
          <Sparkles className="size-7" /> Módulos recomendados na hora
        </motion.div>
      </div>
    </motion.div>
  );
}

const PLANS = [["Start", "129", "Até 3 usuários · CRM, vendas, financeiro e estoque"], ["Pro", "289", "Até 10 usuários · compras, serviços, agenda, metas e DRE"], ["Business", "649", "Até 40 usuários · produção e módulos especializados"]] as const;
function Plans() {
  return (
    <motion.div {...sectionMotion} className="absolute inset-0 flex flex-col items-center justify-center">
      <h2 className="font-display text-center text-[92px] font-bold leading-[1] tracking-[-0.045em] text-navy"><Words text="Planos simples." delay={0.1} /></h2>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-5 text-[34px] text-navy/65">Sem taxa de implantação. Cancele quando quiser.</motion.p>
      <div className="mt-16 flex items-end gap-8">
        {PLANS.map(([n, p, d], i) => {
          const hi = n === "Pro";
          return (
            <motion.div key={n} initial={{ opacity: 0, y: 80, rotate: (i - 1) * 6 }} animate={{ opacity: 1, y: hi ? -24 : 0, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 18, delay: 0.6 + i * 0.18 }}
              className={cn("relative w-[460px] overflow-hidden rounded-[34px] p-10 shadow-[0_50px_100px_-40px_rgba(15,41,66,0.55)]", hi ? "bg-navy text-white" : "bg-white text-navy")}>
              {hi && <span className="absolute right-8 top-9 rounded-full bg-[#ff168d] px-4 py-1.5 text-[18px] font-semibold">Mais escolhido</span>}
              <p className="font-display text-[44px] font-bold">{n}</p>
              <p className="mt-6 flex items-baseline gap-2"><span className="text-[30px]">R$</span><span className="font-display text-[100px] font-bold leading-none tracking-[-0.05em] tabular-nums"><CountUp to={Number(p)} delay={0.9 + i * 0.18} /></span><span className={cn("text-[26px]", hi ? "text-white/60" : "text-navy/50")}>/mês</span></p>
              <p className={cn("mt-6 text-[23px] leading-snug", hi ? "text-white/75" : "text-navy/65")}>{d}</p>
            </motion.div>
          );
        })}
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8, duration: 0.7, ease: EASE }} className="mt-14 flex items-center gap-4 rounded-full bg-white px-9 py-4 text-[28px] text-navy shadow-[0_20px_40px_-24px_rgba(15,41,66,0.5)]">
        <ShieldCheck className="size-8 text-[#ff168d]" /> 14 dias grátis · pagamento por PIX, boleto ou cartão
      </motion.div>
    </motion.div>
  );
}

function Cta() {
  return (
    <motion.div {...sectionMotion} className="absolute inset-0 flex flex-col items-center justify-center text-center">
      {Array.from({ length: 26 }, (_, k) => {
        const a = (k / 26) * Math.PI * 2;
        return <motion.span key={k} className="absolute left-1/2 top-[260px] size-4 rounded-full" style={{ background: k % 2 ? "#ff168d" : "#4aa8e0" }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.5 }} animate={{ x: Math.cos(a) * (420 + (k % 4) * 90), y: Math.sin(a) * (260 + (k % 3) * 70), opacity: [0, 1, 0], scale: [0.5, 1.2, 0.6] }}
          transition={{ duration: 2.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }} />;
      })}
      <LogoMark size={130} />
      <h2 className="font-display mt-12 text-[120px] font-bold leading-[0.95] tracking-[-0.05em] text-navy">
        <Words text="Sua empresa" delay={0.5} /><br /><span className="font-serif-accent text-[1.12em] text-[#ff168d]"><Words text="em movimento." delay={0.8} /></span>
      </h2>
      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 16, delay: 1.6 }}
        className="relative mt-14 overflow-hidden rounded-full bg-[#ff168d] px-14 py-6 text-[40px] font-semibold text-white shadow-[0_30px_70px_-20px_rgba(255,22,141,0.8)]">
        Comece grátis por 14 dias
        <motion.span className="absolute inset-y-0 w-1/3 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)]" initial={{ x: "-150%" }} animate={{ x: "400%" }} transition={{ delay: 2.4, duration: 1.2, repeat: 2, repeatDelay: 0.8 }} />
      </motion.div>
      <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.2, duration: 0.8 }} className="mt-10 font-mono text-[32px] tracking-[0.04em] text-navy/75">nexora-app-black.vercel.app</motion.p>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
/** Partículas que sobem devagar o tempo todo (sensação de movimento contínuo). */
const PARTICLES = Array.from({ length: 34 }, (_, i) => ({ x: (i * 197) % 1920, size: 6 + ((i * 7) % 18), dur: 14 + ((i * 5) % 12), delay: -((i * 3.7) % 20), pink: i % 3 === 0 }));
function Particles() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {PARTICLES.map((p, i) => (
        <motion.span key={i} className="absolute rounded-full" style={{ left: p.x, width: p.size, height: p.size, background: p.pink ? "rgba(255,22,141,0.35)" : "rgba(74,168,224,0.35)", filter: "blur(1px)" }}
          initial={{ y: 1180, opacity: 0 }} animate={{ y: -80, opacity: [0, 1, 1, 0], x: [0, 30, -20, 10] }}
          transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: "linear" }} />
      ))}
    </div>
  );
}

/** Cortina diagonal (rosa → azul) que varre a tela a cada troca de bloco. */
function Wipe() {
  return (
    <motion.div className="pointer-events-none absolute inset-0 z-40" initial={{ x: "-130%" }} animate={{ x: "130%" }} transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}>
      <div className="absolute inset-y-[-20%] left-1/2 w-[70%] -translate-x-1/2 -skew-x-12" style={{ background: "linear-gradient(90deg, rgba(74,168,224,0) 0%, rgba(74,168,224,0.85) 25%, #ff168d 50%, rgba(74,168,224,0.85) 75%, rgba(74,168,224,0) 100%)" }} />
    </motion.div>
  );
}

/** Legenda da narração (para quem assiste sem som). */
function Subtitle({ text, show }: { text: string; show: boolean }) {
  return (
    <AnimatePresence mode="wait">
      {show && (
        <motion.div key={text} className="pointer-events-none absolute inset-x-0 bottom-[70px] z-30 flex justify-center px-40"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }}>
          <p className="max-w-[1500px] rounded-2xl bg-navy/88 px-8 py-3.5 text-center text-[30px] font-medium leading-snug text-white shadow-[0_20px_50px_-20px_rgba(15,41,66,0.7)] backdrop-blur">{text}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ExplainerVideo() {
  const capture = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("capture");
  const [started, setStarted] = useState(!capture);
  const time = useTime();
  const t0 = useRef<number | null>(null);
  const tSec = useMotionValue(0);
  const [section, setSection] = useState<Section>("intro");
  const [feat, setFeat] = useState(0);
  const [phase, setPhase] = useState<ProblemPhase>("chaos");
  const [sub, setSub] = useState<{ text: string; show: boolean }>({ text: "", show: false });
  const [wipeKey, setWipeKey] = useState(0);
  const lastSection = useRef<Section>("intro");

  useEffect(() => {
    if (!capture) return;
    const go = () => setStarted(true);
    window.addEventListener("nx-start", go);
    (window as unknown as { __nxReady?: boolean }).__nxReady = true;
    return () => window.removeEventListener("nx-start", go);
  }, [capture]);

  useMotionValueEvent(time, "change", (ms) => {
    if (!started) return;
    if (t0.current === null) t0.current = ms;
    const t = (ms - t0.current) / 1000;
    tSec.set(t);
    const { cur, section: s, feat: k } = sectionAt(t);
    if (lastSection.current !== s) { lastSection.current = s; if (t > 0.5) setWipeKey((w) => w + 1); setSection(s); }
    setFeat((prev) => (prev === k ? prev : k));
    if (s === "problem" && cur.voiceDur) {
      const rel = (t - cur.voiceAt) / cur.voiceDur;
      const ph: ProblemPhase = rel < 0.47 ? "chaos" : rel < 0.68 ? "crossed" : "question";
      setPhase((p) => (p === ph ? p : ph));
    }
    const speaking = cur.voiceDur !== null && t >= cur.voiceAt - 0.1 && t <= cur.voiceAt + cur.voiceDur + 0.25;
    // legenda frase a frase, com tempo proporcional ao tamanho de cada frase
    const parts = cur.text.match(/[^.?!…:]+[.?!…:]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [cur.text];
    const total = parts.reduce((a, x) => a + x.length, 0);
    const rel = cur.voiceDur ? Math.min(0.999, Math.max(0, (t - cur.voiceAt) / cur.voiceDur)) : 0;
    let acc = 0, chunk = parts[0];
    for (const x of parts) { if (rel * total < acc + x.length) { chunk = x; break; } acc += x.length; chunk = x; }
    setSub((p) => (p.text === chunk && p.show === speaking ? p : { text: chunk, show: speaking }));
  });
  const progress = useTransform(tSec, [0, VIDEO_SECONDS], [0, 1]);
  // câmera que nunca para: leve "respiração" e deriva contínua
  const camScale = useTransform(tSec, (v) => 1.015 + Math.sin(v * 0.35) * 0.015);
  const camX = useTransform(tSec, (v) => Math.sin(v * 0.21) * 14);
  const camY = useTransform(tSec, (v) => Math.cos(v * 0.17) * 10);

  return (
    <div className="relative overflow-hidden font-[family-name:var(--font-site)] text-navy" style={{ width: VIDEO_W, height: VIDEO_H }}>
      <Backdrop />
      <Particles />
      <motion.div className="absolute inset-0" style={{ scale: camScale, x: camX, y: camY }}>
        {started && (
          <AnimatePresence>
            {section === "intro" && <Intro key="intro" />}
            {section === "problem" && <Problem key="problem" phase={phase} />}
            {section === "solution" && <Solution key="solution" />}
            {section === "features" && <Features key="features" idx={feat} />}
            {section === "segments" && <Segments key="segments" />}
            {section === "plans" && <Plans key="plans" />}
            {section === "cta" && <Cta key="cta" />}
          </AnimatePresence>
        )}
      </motion.div>
      {wipeKey > 0 && <Wipe key={wipeKey} />}
      <Subtitle text={sub.text} show={started && sub.show} />
      {/* marca d'água e progresso */}
      <AnimatePresence>
        {started && section !== "intro" && section !== "cta" && section !== "solution" && (
          <motion.div key="wm" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} exit={{ opacity: 0 }} className="absolute right-12 top-10 z-30 flex items-center gap-3">
            <LogoMark size={40} draw={false} /><span className="font-display text-[22px] font-bold tracking-[0.14em]">NEXORA</span>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div className="absolute bottom-0 left-0 z-30 h-[6px] w-full origin-left" style={{ scaleX: progress, background: `linear-gradient(90deg,#4aa8e0,${PINK})` }} />
    </div>
  );
}
