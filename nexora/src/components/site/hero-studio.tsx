"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Icon } from "@/components/app/icon";
import { cn } from "@/lib/utils/cn";

export type HeroSegment = { code: string; name: string; icon: string; essential: string[]; recommended: string[] };

type Story = {
  noun: string;
  kpi: [label: string, value: string, delta: string];
  feed: [title: string, detail: string, tone: "pink" | "sky" | "navy"][];
  ai: [q: string, a: string];
  bars: number[];
};

/** Cenas ilustrativas por segmento (exemplos — não são dados reais de clientes). */
const STORIES: Record<string, Story> = {
  retail: { noun: "lojas", kpi: ["Vendas hoje", "R$ 8.420", "+12%"], bars: [30, 42, 38, 55, 49, 66, 72], feed: [["PIX recebido", "Pedido #1042 · R$ 189,90", "pink"], ["Estoque baixo", "Tênis Runner 41 · 2 un.", "navy"], ["Novo cliente", "Juliana Prado", "sky"]], ai: ["Qual produto mais vendeu na semana?", "Camiseta Básica Preta: 64 unidades, R$ 3.776."] },
  services: { noun: "agências", kpi: ["A receber no mês", "R$ 23.900", "+8%"], bars: [40, 35, 52, 48, 61, 58, 70], feed: [["Proposta aprovada", "Site institucional · R$ 7.500", "pink"], ["Tarefa concluída", "Entrega do layout v2", "sky"], ["Boleto pago", "Vértice · R$ 2.400", "navy"]], ai: ["Quem está com pagamento atrasado?", "2 clientes somam R$ 4.150. O maior é o Studio Lume (12 dias)."] },
  industry: { noun: "fábricas", kpi: ["Produção da semana", "1.240 un.", "+6%"], bars: [50, 54, 47, 62, 66, 60, 74], feed: [["Ordem concluída", "OP-0381 · 300 caixas kraft", "pink"], ["Compra recebida", "Papelão 2 mm · 1,2 t", "sky"], ["Pedido confirmado", "Distribuidora Sul · R$ 18.600", "navy"]], ai: ["Que insumo vai faltar primeiro?", "Cola PVA: estoque para 4 dias no ritmo atual."] },
  clinic: { noun: "clínicas", kpi: ["Atendimentos hoje", "18", "+3"], bars: [44, 50, 46, 58, 52, 63, 61], feed: [["Atendimento agendado", "Dra. Lívia · 14h30", "sky"], ["Pagamento recebido", "Consulta · R$ 280,00", "pink"], ["Retorno marcado", "Paciente M. Alves", "navy"]], ai: ["Quanto faturei com consultas este mês?", "R$ 21.840 em 78 atendimentos, 9% acima de outubro."] },
  salon: { noun: "salões", kpi: ["Horários hoje", "23", "lotado às 16h"], bars: [36, 48, 52, 44, 63, 70, 68], feed: [["Horário marcado", "Corte + escova · 16h", "sky"], ["PIX recebido", "Coloração · R$ 240,00", "pink"], ["Cliente voltou", "Renata S. · 5ª visita", "navy"]], ai: ["Quais serviços mais rendem?", "Coloração: 41% do faturamento do mês."] },
  restaurant: { noun: "restaurantes", kpi: ["Vendas hoje", "R$ 6.930", "+15%"], bars: [28, 34, 31, 47, 58, 76, 81], feed: [["Venda fechada", "Mesa 7 · R$ 214,50", "pink"], ["Estoque baixo", "Muçarela · 3 kg", "navy"], ["Compra lançada", "Hortifrúti · R$ 640,00", "sky"]], ai: ["Qual prato mais saiu na semana?", "Parmegiana: 132 pedidos, R$ 7.920."] },
  workshop: { noun: "oficinas", kpi: ["Serviços em andamento", "9", "2 prontos"], bars: [38, 41, 50, 46, 55, 59, 64], feed: [["OS aberta", "Revisão 40 mil km · Onix 2021", "sky"], ["Peça baixada", "Pastilha de freio dianteira", "navy"], ["Pagamento recebido", "OS-2210 · R$ 1.380,00", "pink"]], ai: ["Qual peça preciso repor?", "Filtro de óleo: 3 em estoque, saída média de 11 por semana."] },
  construction: { noun: "construtoras", kpi: ["Custo da obra", "R$ 412 mil", "68% do orçado"], bars: [20, 28, 37, 45, 52, 60, 68], feed: [["Compra aprovada", "Cimento CP-II · 120 sacos", "pink"], ["Tarefa concluída", "Concretagem da laje 2", "sky"], ["Conta a pagar", "Betoneira · R$ 900,00", "navy"]], ai: ["Quanto já gastei na Obra Jardins?", "R$ 412.300, 68% do orçamento previsto."] },
  education: { noun: "escolas", kpi: ["Mensalidades em dia", "94%", "+2 p.p."], bars: [70, 72, 69, 75, 78, 80, 84], feed: [["Matrícula nova", "Inglês B1 · turma da noite", "sky"], ["Mensalidade paga", "P. Costa · R$ 390,00", "pink"], ["Lembrete pronto", "3 mensalidades vencendo", "navy"]], ai: ["Quem está com mensalidade atrasada?", "6 alunos somam R$ 2.340. Os lembretes estão prontos."] },
  events: { noun: "eventos", kpi: ["Eventos no mês", "7", "2 esta semana"], bars: [22, 30, 45, 40, 58, 66, 79], feed: [["Contrato fechado", "Casamento Lima · R$ 24.000", "pink"], ["Sinal recebido", "Festa de 15 anos · R$ 3.000", "sky"], ["Tarefa", "Confirmar buffet · sexta", "navy"]], ai: ["Quanto falta receber de dezembro?", "R$ 41.500 em 5 contratos."] },
  transport: { noun: "transportadoras", kpi: ["Entregas hoje", "64", "+9"], bars: [48, 52, 58, 55, 63, 67, 71], feed: [["Frete faturado", "Rota Campinas · R$ 1.850", "pink"], ["Serviço concluído", "Coleta CD Norte", "sky"], ["Cliente novo", "Atacado Vale", "navy"]], ai: ["Qual cliente mais gerou frete?", "Atacado Vale: R$ 18.400 no mês."] },
};
const FALLBACK = STORIES.retail;
const EASE = [0.22, 1, 0.36, 1] as const;

function useParallax() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 60, damping: 18 });
  const sy = useSpring(y, { stiffness: 60, damping: 18 });
  const onMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }, [x, y]);
  const onLeave = useCallback(() => { x.set(0); y.set(0); }, [x, y]);
  return { sx, sy, onMove, onLeave };
}

function Float({ children, depth, sx, sy, className, rotate = 0 }: { children: React.ReactNode; depth: number; sx: MotionValue<number>; sy: MotionValue<number>; className?: string; rotate?: number }) {
  const tx = useTransform(sx, (v) => v * depth);
  const ty = useTransform(sy, (v) => v * depth);
  return (
    <motion.div style={{ x: tx, y: ty, rotate }} className={className}>
      {children}
    </motion.div>
  );
}

/** Selo circular com texto girando — assinatura visual do site. */
export function SpinBadge({ text, className, center }: { text: string; className?: string; center?: React.ReactNode }) {
  const chars = `${text} • `.repeat(2);
  return (
    <div className={cn("relative grid size-28 place-items-center", className)} aria-hidden>
      <svg viewBox="0 0 120 120" className="spin-slow absolute inset-0 size-full">
        <defs><path id="nx-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
        <text className="fill-current font-mono text-[10.2px] uppercase tracking-[0.2em]"><textPath href="#nx-circle">{chars}</textPath></text>
      </svg>
      {center}
    </div>
  );
}

const TONE = { pink: "bg-[#ff168d]", sky: "bg-[#4aa8e0]", navy: "bg-navy" };

export function HeroStudio({ segments, trialDays }: { segments: HeroSegment[]; trialDays: number }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(() => Math.max(0, segments.findIndex((s) => s.code === "restaurant")));
  const [auto, setAuto] = useState(true);
  const [tick, setTick] = useState(0);
  const seg = segments[index] ?? segments[0];
  const story = (seg && STORIES[seg.code]) || FALLBACK;
  const { sx, sy, onMove, onLeave } = useParallax();

  // Troca automática de segmento até o visitante escolher o seu.
  useEffect(() => {
    if (!auto || reduce || segments.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % segments.length), 5200);
    return () => clearInterval(t);
  }, [auto, reduce, segments.length]);

  // Feed "ao vivo": a lista gira a cada 1,8 s.
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setTick((n) => n + 1), 1800);
    return () => clearInterval(t);
  }, [reduce]);

  if (!seg) return null;
  const feed = [0, 1, 2].map((k) => story.feed[(tick + k) % story.feed.length]);
  const pick = (i: number) => { setAuto(false); setIndex(i); };

  return (
    <section className="site-sky relative overflow-clip" onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="site-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_65%_35%,black,transparent)]" aria-hidden />
      <div className="pointer-events-none absolute -right-40 top-10 h-[520px] w-[520px] rounded-full bg-white/70 blur-[100px]" aria-hidden />

      <div className="relative mx-auto grid w-full max-w-[1240px] gap-12 px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.02fr_1fr] lg:gap-8 lg:pb-24 lg:pt-20">
        {/* Texto */}
        <div className="relative z-10 min-w-0">
          <p className="rise-word inline-flex items-center gap-2 rounded-full bg-white/80 py-1 pl-1 pr-3 text-[12.5px] text-navy/75 shadow-[0_8px_30px_-12px_rgba(28,110,164,0.45)]">
            <span className="rounded-full bg-[#ff168d] px-2 py-0.5 text-[11px] font-semibold text-white">Sob medida</span>
            {segments.length} segmentos, um sistema
          </p>
          <h1 className="font-display mt-7 text-[44px] font-semibold leading-[0.95] tracking-[-0.05em] text-navy sm:text-[76px] lg:text-[84px]">
            <span className="rise-word">Gestão</span>{" "}
            <span className="rise-word" style={{ animationDelay: "70ms" }}>que veste</span>
            <br />
            <span className="rise-word text-navy/55" style={{ animationDelay: "140ms" }}>o seu negócio:</span>
            <br />
            <span className="relative inline-block h-[1.1em] min-w-[6ch] overflow-hidden align-bottom">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={story.noun}
                  className="font-serif-accent absolute left-0 top-0 whitespace-nowrap pr-3 text-[1.08em] text-[#ff168d]"
                  initial={reduce ? false : { y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={reduce ? undefined : { y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.6, ease: EASE }}
                >
                  {story.noun}.
                </motion.span>
              </AnimatePresence>
              <span className="invisible font-serif-accent pr-3 text-[1.08em]">transportadoras.</span>
            </span>
          </h1>
          <p className="rise-word mt-6 max-w-[33rem] text-pretty text-[17px] leading-relaxed text-navy/70 sm:text-[18.5px]" style={{ animationDelay: "300ms" }}>
            Escolha o seu segmento e veja o NEXORA se montar para ele: os módulos certos, os números que importam e uma IA que responde com os dados da sua empresa.
          </p>

          <div className="rise-word mt-8" style={{ animationDelay: "380ms" }}>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-navy/55">Qual é o seu negócio?</p>
            <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="radiogroup" aria-label="Segmento">
              {segments.map((s, i) => (
                <button
                  key={s.code}
                  type="button"
                  role="radio"
                  aria-checked={i === index}
                  onClick={() => pick(i)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition-all",
                    i === index
                      ? "border-navy bg-navy text-white shadow-[0_8px_24px_-10px_rgba(15,41,66,0.6)]"
                      : "border-navy/15 bg-white/70 text-navy/80 hover:border-navy/35 hover:bg-white",
                  )}
                >
                  <Icon name={s.icon} className="size-3.5" />
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          <div className="rise-word mt-8 flex flex-col gap-3 sm:flex-row sm:items-center" style={{ animationDelay: "460ms" }}>
            <Link
              href="/cadastro"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#ff168d] px-7 text-[15px] font-medium text-white shadow-[0_14px_40px_-12px_rgba(255,22,141,0.75)] transition-colors hover:bg-[#e60f7d]"
            >
              Montar o meu grátis por {trialDays} dias
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/planos" className="inline-flex h-12 items-center justify-center rounded-full border border-navy/15 bg-white/60 px-6 text-[15px] text-navy/85 transition-colors hover:bg-white">
              Ver planos
            </Link>
          </div>
        </div>

        {/* Vitrine viva */}
        <div className="relative min-h-[540px] min-w-0 sm:min-h-[580px]" aria-live="polite">
          <p className="sr-only">Exemplo ilustrativo para {seg.name}: {story.kpi[0]} {story.kpi[1]}.</p>
          <AnimatePresence mode="wait">
            <motion.div
              key={seg.code}
              className="absolute inset-0"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.25 } }}
            >
              {/* Módulos */}
              <Float depth={-14} sx={sx} sy={sy} rotate={-2.5} className="absolute left-0 top-2 w-[78%] sm:w-[62%]">
                <motion.div initial={reduce ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE }}
                  className="rounded-[26px] bg-white p-5 shadow-[0_30px_70px_-30px_rgba(28,110,164,0.55)]">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-xl bg-[#ff168d] text-white"><Icon name={seg.icon} className="size-[18px]" /></span>
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-navy/50">Montado para</p>
                      <p className="truncate text-[14.5px] font-semibold text-navy">{seg.name}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {seg.essential.map((m, i) => (
                      <motion.span key={m} initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 380, damping: 22 }}
                        className="inline-flex items-center gap-1 rounded-full bg-navy px-2.5 py-1 text-[12px] font-medium text-white">
                        <Check className="size-3 text-[#ff8ac4]" />{m}
                      </motion.span>
                    ))}
                    {seg.recommended.slice(0, 3).map((m, i) => (
                      <motion.span key={m} initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 + (seg.essential.length + i) * 0.07, type: "spring", stiffness: 380, damping: 22 }}
                        className="rounded-full border border-dashed border-navy/25 px-2.5 py-1 text-[12px] text-navy/70">
                        + {m}
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              </Float>

              {/* KPI */}
              <Float depth={22} sx={sx} sy={sy} rotate={2} className="absolute right-0 top-[30%] w-[60%] sm:top-[24%] sm:w-[46%]">
                <motion.div initial={reduce ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE, delay: 0.12 }}
                  className="rounded-[26px] bg-navy p-5 text-white shadow-[0_30px_70px_-25px_rgba(15,41,66,0.7)]">
                  <p className="text-[12px] text-white/60">{story.kpi[0]}</p>
                  <p className="font-display mt-1 text-[30px] font-semibold leading-none tracking-[-0.04em] tabular sm:text-[34px]">{story.kpi[1]}</p>
                  <p className="mt-1.5 inline-flex rounded-full bg-[#ff168d]/90 px-2 py-0.5 text-[11px] font-semibold">{story.kpi[2]}</p>
                  <div className="mt-4 flex h-14 items-end gap-1.5">
                    {story.bars.map((h, i) => (
                      <motion.span key={i} className={cn("flex-1 rounded-t-[5px]", i === story.bars.length - 1 ? "bg-[#ff168d]" : "bg-[#a8daf7]/80")}
                        initial={reduce ? false : { height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: 0.25 + i * 0.05, duration: 0.6, ease: EASE }} />
                    ))}
                  </div>
                </motion.div>
              </Float>

              {/* Feed ao vivo */}
              <Float depth={-24} sx={sx} sy={sy} rotate={1.2} className="absolute bottom-[19%] left-[2%] w-[74%] sm:bottom-[16%] sm:left-[6%] sm:w-[54%]">
                <motion.div initial={reduce ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE, delay: 0.22 }}
                  className="rounded-[26px] bg-white/90 p-4 shadow-[0_30px_70px_-30px_rgba(28,110,164,0.55)] backdrop-blur">
                  <p className="flex items-center gap-2 px-1 font-mono text-[10px] uppercase tracking-[0.16em] text-navy/55">
                    <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#ff168d] opacity-60" /><span className="relative size-2 rounded-full bg-[#ff168d]" /></span>
                    Ao vivo
                  </p>
                  <ul className="mt-2.5 space-y-1.5">
                    <AnimatePresence initial={false} mode="popLayout">
                      {feed.map(([t, d, tone]) => (
                        <motion.li key={`${t}-${d}`} layout
                          initial={reduce ? false : { opacity: 0, y: -14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduce ? undefined : { opacity: 0, y: 14, scale: 0.96 }}
                          transition={{ duration: 0.45, ease: EASE }}
                          className="flex items-center gap-2.5 rounded-2xl bg-[#f3faff] px-3 py-2">
                          <span className={cn("size-2 shrink-0 rounded-full", TONE[tone])} />
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-semibold text-navy">{t}</span>
                            <span className="block truncate text-[11.5px] text-navy/60">{d}</span>
                          </span>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </motion.div>
              </Float>

              {/* IA */}
              <Float depth={30} sx={sx} sy={sy} rotate={-1.5} className="absolute bottom-0 right-0 w-[70%] sm:w-[50%]">
                <motion.div initial={reduce ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE, delay: 0.32 }}
                  className="rounded-[26px] bg-[#ff168d] p-4 text-white shadow-[0_30px_70px_-25px_rgba(255,22,141,0.7)]">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80"><Sparkles className="size-3.5" /> NEXORA AI</p>
                  <p className="mt-2 text-[13px] text-white/85">“{story.ai[0]}”</p>
                  <p className="mt-2 rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-[12.5px] leading-snug text-navy">{story.ai[1]}</p>
                </motion.div>
              </Float>
            </motion.div>
          </AnimatePresence>

          <SpinBadge text="feito sob medida" className="absolute -top-6 right-[4%] hidden text-navy/70 sm:grid" center={<span className="size-3 rounded-full bg-[#ff168d]" />} />
          <p className="absolute -bottom-7 left-0 font-mono text-[10px] uppercase tracking-[0.16em] text-navy/45">Exemplo ilustrativo</p>
        </div>
      </div>
    </section>
  );
}
