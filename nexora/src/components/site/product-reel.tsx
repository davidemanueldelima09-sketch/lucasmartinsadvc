"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from "motion/react";
import {
  ArrowRight, Bell, Boxes, CalendarDays, ChartColumn, Check, Download, Factory, FileSpreadsheet, IdCard, LayoutGrid,
  ListChecks, Lock, Megaphone, MessageCircle, Phone, ShieldCheck, ShoppingBag, Truck, Users, Wallet, Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

/**
 * "Vídeo" do produto feito em HTML: 12 cenas (~1 min) com movimentos de câmera (zoom, pan), cursor,
 * legendas e barra de progresso clicável. Canvas virtual 1280×800 escalado ao contêiner.
 * Todas as telas representam funções reais do painel; os dados são ilustrativos.
 */
export const REEL_W = 1280;
export const REEL_H = 800;
const EASE = [0.22, 1, 0.36, 1] as const;
const SIDE = 220;
const TOP = 92; // barra da janela (36) + topo do app (56)

type Cam = [scale: number, cx: number, cy: number];
type Scene = { key: string; nav: string; title: string; caption: string; d: number; cam: Cam[]; Body: (p: { d: number }) => React.ReactNode };

/** Converte foco (centro + zoom) em translate, sem mostrar bordas vazias. */
function camTo([s, cx, cy]: Cam) {
  const x = Math.min(0, Math.max(REEL_W - REEL_W * s, REEL_W / 2 - cx * s));
  const y = Math.min(0, Math.max(REEL_H - REEL_H * s, REEL_H / 2 - cy * s));
  return { scale: s, x, y };
}
const FULL: Cam = [1, 640, 400];

// ---------------------------------------------------------------------------
// peças
// ---------------------------------------------------------------------------
function Count({ to, from = 0, prefix = "", suffix = "", delay = 0, dur = 1.4 }: { to: number; from?: number; prefix?: string; suffix?: string; delay?: number; dur?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = animate(from, to, { duration: dur, delay, ease: EASE, onUpdate: (v) => (el.textContent = prefix + Math.round(v).toLocaleString("pt-BR") + suffix) });
    return () => c.stop();
  }, [to, from, prefix, suffix, delay, dur]);
  return <span ref={ref}>{prefix + from.toLocaleString("pt-BR") + suffix}</span>;
}

function Cursor({ path, d, clicks = [] }: { path: [number, number, number][]; d: number; clicks?: number[] }) {
  // path: [segundo, x, y] em coordenadas da área de conteúdo
  const times = path.map(([t]) => Math.min(1, t / d));
  return (
    <motion.div className="pointer-events-none absolute left-0 top-0 z-30" initial={{ x: path[0][1], y: path[0][2] }}
      animate={{ x: path.map((p) => p[1]), y: path.map((p) => p[2]) }} transition={{ duration: d, times, ease: "easeInOut" }}>
      {clicks.map((c) => (
        <motion.span key={c} className="absolute -left-4 -top-4 size-8 rounded-full bg-[#ff168d]/35" initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 0.3, 1.8], opacity: [0, 1, 0] }} transition={{ delay: c, duration: 0.6 }} />
      ))}
      <svg width="22" height="26" viewBox="0 0 22 26" className="drop-shadow-[0_4px_8px_rgba(15,41,66,0.35)]"><path d="M2 2l17 10.5-7.6 1.6L8 22z" fill="#0f2942" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </motion.div>
  );
}

function Card({ className, children, delay = 0 }: { className?: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay }}
      className={cn("rounded-xl border border-[#dcebf5] bg-white p-4", className)}>
      {children}
    </motion.div>
  );
}

function Title({ t, sub, action }: { t: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between">
      <div>
        {sub && <p className="text-[12.5px] text-[#7d8fa1]">{sub}</p>}
        <p className="text-[24px] font-semibold tracking-[-0.02em]">{t}</p>
      </div>
      {action}
    </div>
  );
}

function Btn({ children, primary, press }: { children: React.ReactNode; primary?: boolean; press?: number }) {
  return (
    <motion.span animate={press !== undefined ? { scale: [1, 1, 0.92, 1] } : undefined} transition={press !== undefined ? { delay: press - 0.1, duration: 0.35, times: [0, 0.01, 0.5, 1] } : undefined}
      className={cn("inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13.5px] font-medium", primary ? "bg-[#ff168d] text-white shadow-[0_8px_20px_-8px_rgba(255,22,141,0.8)]" : "border border-[#dcebf5] bg-white")}>
      {children}
    </motion.span>
  );
}

function Toast({ at, title, text, tone = "ok" }: { at: number; title: string; text: string; tone?: "ok" | "pink" }) {
  return (
    <motion.div initial={{ opacity: 0, y: 24, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: at, duration: 0.5, ease: EASE }}
      className="absolute bottom-6 right-6 z-20 flex w-[340px] items-start gap-3 rounded-xl border border-[#dcebf5] bg-white p-3.5 shadow-[0_20px_40px_-20px_rgba(15,41,66,0.45)]">
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-white", tone === "pink" ? "bg-[#ff168d]" : "bg-[#0f9f6e]")}><Check className="size-4" /></span>
      <span><span className="block text-[13.5px] font-semibold">{title}</span><span className="block text-[12px] text-[#5a6d80]">{text}</span></span>
    </motion.div>
  );
}

function Swap({ at, from, to }: { at: number; from: React.ReactNode; to: React.ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), at * 1000); return () => clearTimeout(t); }, [at]);
  return (
    <span className="relative inline-grid">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={on ? "b" : "a"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
          {on ? to : from}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const pill = (tone: "sky" | "green" | "pink" | "gray" | "yellow") =>
  cn("inline-flex w-fit rounded-full px-2 py-0.5 text-[11.5px] font-medium",
    tone === "sky" && "bg-[#e4f4fe] text-[#1c6ea4]", tone === "green" && "bg-[#e8f7f1] text-[#0f9f6e]",
    tone === "pink" && "bg-[#fff0f7] text-[#c20068]", tone === "gray" && "bg-[#f3faff] text-[#5a6d80]", tone === "yellow" && "bg-[#fffbd6] text-[#6b5f00]");

// ---------------------------------------------------------------------------
// cenas (coordenadas do cursor relativas à área de conteúdo 1060×708)
// ---------------------------------------------------------------------------
function Dashboard() {
  return (
    <div>
      <Title sub="sábado, 28 de novembro" t="Boa tarde, Marina" action={<div className="flex gap-2"><Btn>Novo lançamento</Btn><Btn primary>Novo pedido</Btn></div>} />
      <div className="grid grid-cols-4 gap-3">
        {[["Faturamento do mês", 184320, "+12,4%"], ["Despesas do mês", 97410, "−3,1%"], ["A receber", 41200, "3 vencendo"], ["Saldo em caixa", 86910, "conta principal"]].map(([l, v, h], i) => (
          <Card key={l as string} delay={0.1 * i}>
            <p className="text-[12.5px] text-[#5a6d80]">{l as string}</p>
            <p className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em] tabular-nums"><Count to={v as number} prefix="R$ " delay={0.3 + 0.1 * i} /></p>
            <p className={cn("mt-1 text-[11.5px]", i === 0 ? "font-medium text-[#0f9f6e]" : "text-[#7d8fa1]")}>{h as string}</p>
          </Card>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-[1.75fr_1fr] gap-3">
        <Card delay={0.3}>
          <p className="text-[14px] font-semibold">Receitas x despesas</p>
          <div className="mt-4 flex h-[170px] items-end gap-2.5">
            {[38, 44, 41, 52, 48, 57, 61, 55, 66, 72, 69, 84].map((h, i) => (
              <div key={i} className="flex h-full flex-1 items-end gap-1">
                <motion.span className="w-1/2 rounded-t bg-[#ff168d]" initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: 0.8 + i * 0.06, duration: 0.8, ease: EASE }} />
                <motion.span className="w-1/2 rounded-t bg-[#4aa8e0]" initial={{ height: 0 }} animate={{ height: `${h * 0.62}%` }} transition={{ delay: 0.85 + i * 0.06, duration: 0.8, ease: EASE }} />
              </div>
            ))}
          </div>
        </Card>
        <Card delay={0.4}>
          <p className="text-[14px] font-semibold">Hoje</p>
          <ul className="mt-3 space-y-2 text-[13px]">
            {[["7 pedidos confirmados", "sky"], ["3 contas vencendo", "yellow"], ["1 produto para repor", "pink"], ["12 tarefas da equipe", "gray"]].map(([t, tone], i) => (
              <motion.li key={t} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.2 + i * 0.15 }} className="flex items-center justify-between rounded-lg border border-[#eef5fa] px-3 py-2.5">
                {t}<span className={pill(tone as "sky")}>ver</span>
              </motion.li>
            ))}
          </ul>
        </Card>
      </div>
      <Card className="mt-3" delay={0.5}>
        <p className="text-[14px] font-semibold">Últimos pedidos</p>
        {[["#1043", "Padaria Central", "R$ 1.890,00", "Confirmado"], ["#1042", "Mercado Bom Preço", "R$ 4.380,00", "Entregue"], ["#1041", "Empório Serra", "R$ 1.912,00", "Entregue"]].map(([n, c, v, st]) => (
          <div key={n} className="grid grid-cols-[80px_1fr_140px_120px] border-t border-[#eef5fa] py-2.5 text-[13px]">
            <span className="font-mono text-[#7d8fa1]">{n}</span><span className="font-medium">{c}</span><span className="tabular-nums">{v}</span><span className={pill(st === "Confirmado" ? "sky" : "gray")}>{st}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

const FUNNEL = [
  ["Novo", ["Café da Praça|R$ 2.100", "Hotel Atlântico|R$ 8.900"]],
  ["Qualificado", ["Rede Vila Nova|R$ 15.300", "Studio Lume|R$ 3.400"]],
  ["Proposta", ["Padaria Central|R$ 12.400", "Empório Serra|R$ 6.700"]],
  ["Ganho", ["Mercado Bom Preço|R$ 21.000"]],
] as const;
function Funnel({ d }: { d: number }) {
  return (
    <div>
      <Title sub="CRM" t="Funil de vendas" action={<Btn primary>Nova oportunidade</Btn>} />
      <div className="grid grid-cols-4 gap-3">
        {FUNNEL.map(([col, cards], ci) => (
          <Card key={col} className="min-h-[520px] bg-[#f8fcff] p-3" delay={0.08 * ci}>
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-[13.5px] font-semibold">{col}</span>
              <span className="text-[12px] text-[#7d8fa1]">{col === "Ganho" ? <Swap at={3.4} from="R$ 21.000" to="R$ 33.400" /> : col === "Proposta" ? <Swap at={3.4} from="R$ 19.100" to="R$ 6.700" /> : `${cards.length} oport.`}</span>
            </div>
            <div className="space-y-2">
              {cards.map((c, i) => {
                const [n, v] = c.split("|");
                const moving = n === "Padaria Central";
                return (
                  <motion.div key={c} animate={moving ? { opacity: [1, 1, 0], scale: [1, 1.04, 1.04] } : undefined} transition={moving ? { delay: 1.6, duration: 0.5, times: [0, 0.2, 1] } : undefined}
                    className={cn("rounded-lg border bg-white p-3", moving ? "border-[#ff168d]/50" : "border-[#dcebf5]")} style={{ marginTop: i ? 0 : 0 }}>
                    <p className="text-[13.5px] font-medium">{n}</p><p className="mt-1 text-[12.5px] text-[#5a6d80]">{v}</p>
                  </motion.div>
                );
              })}
              {col === "Ganho" && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3.3, duration: 0.5 }} className="rounded-lg border border-[#0f9f6e]/40 bg-[#e8f7f1] p-3">
                  <p className="text-[13.5px] font-medium">Padaria Central</p><p className="mt-1 text-[12.5px] text-[#0f9f6e]">R$ 12.400 · ganho</p>
                </motion.div>
              )}
            </div>
          </Card>
        ))}
      </div>
      {/* cartão arrastado */}
      <motion.div className="absolute z-20 w-[240px] rounded-lg border border-[#ff168d]/60 bg-white p-3 shadow-[0_25px_50px_-20px_rgba(15,41,66,0.5)]"
        initial={{ opacity: 0, x: 550, y: 140, rotate: 0 }} animate={{ opacity: [0, 1, 1, 0], x: [550, 560, 812, 812], y: [140, 150, 230, 230], rotate: [0, -3, 2, 0] }}
        transition={{ delay: 1.7, duration: 1.8, times: [0, 0.1, 0.85, 1] }}>
        <p className="text-[13.5px] font-medium">Padaria Central</p><p className="mt-1 text-[12.5px] text-[#5a6d80]">R$ 12.400</p>
      </motion.div>
      <Cursor d={d} path={[[0, 300, 500], [1.4, 640, 170], [1.8, 645, 175], [3.5, 900, 260], [d, 900, 300]]} clicks={[1.6]} />
      <Toast at={3.6} title="Oportunidade ganha" text="Padaria Central · R$ 12.400 — vira pedido em 1 clique." tone="pink" />
    </div>
  );
}

function Customers() {
  return (
    <div className="grid grid-cols-[1fr_400px] gap-3">
      <div>
        <Title sub="CRM" t="Clientes" action={<Btn primary>Novo cliente</Btn>} />
        <Card className="p-0">
          {[["Padaria Central", "12.345.678/0001-90", "Campinas · SP", "R$ 38.200"], ["Mercado Bom Preço", "98.765.432/0001-10", "Jundiaí · SP", "R$ 61.900"], ["Empório Serra", "11.222.333/0001-44", "Atibaia · SP", "R$ 22.450"], ["Café da Praça", "45.678.901/0001-22", "Campinas · SP", "R$ 9.870"], ["Rede Vila Nova", "33.444.555/0001-66", "Sorocaba · SP", "R$ 74.300"], ["Hotel Atlântico", "77.888.999/0001-11", "Santos · SP", "R$ 15.600"]].map(([n, doc, city, v], i) => (
            <motion.div key={n} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }}
              className={cn("grid grid-cols-[1.3fr_1.1fr_1fr_100px] items-center border-b border-[#eef5fa] px-4 py-3.5 text-[13px]", i === 0 && "bg-[#fff0f7]")}>
              <span className="font-medium">{n}</span><span className="font-mono text-[12px] text-[#7d8fa1]">{doc}</span><span className="text-[#5a6d80]">{city}</span><span className="text-right tabular-nums">{v}</span>
            </motion.div>
          ))}
        </Card>
      </div>
      <Card className="mt-[60px]" delay={0.5}>
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-[#ff168d] text-[14px] font-semibold text-white">PC</span>
          <div><p className="text-[16px] font-semibold">Padaria Central</p><p className="text-[12.5px] text-[#7d8fa1]">Cliente desde março · 42 pedidos</p></div>
        </div>
        <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ delay: 2.6, duration: 0.6 }} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#25a35a] px-3 py-2 text-[13px] font-medium text-white"><MessageCircle className="size-4" /> Conversar no WhatsApp</motion.div>
        <p className="mt-5 text-[12px] font-medium uppercase tracking-[0.12em] text-[#7d8fa1]">Histórico</p>
        <ul className="mt-2 space-y-2.5">
          {[[Phone, "Ligação", "Pediu tabela de preços de dezembro"], [MessageCircle, "WhatsApp", "Confirmou entrega para sexta"], [CalendarDays, "Reunião", "Proposta de contrato anual"]].map(([I, t, s], i) => {
            const Ico = I as typeof Phone;
            return (
              <motion.li key={t as string} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1 + i * 0.3 }} className="flex gap-3 rounded-lg border border-[#eef5fa] p-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e4f4fe] text-[#1c6ea4]"><Ico className="size-4" /></span>
                <span><span className="block text-[13px] font-medium">{t as string}</span><span className="block text-[12px] text-[#5a6d80]">{s as string}</span></span>
              </motion.li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

function QuoteToOrder({ d }: { d: number }) {
  return (
    <div>
      <Title sub="Vendas › Orçamentos" t="Orçamento #0318" action={<Btn primary press={2.2}>Converter em pedido <ArrowRight className="size-4" /></Btn>} />
      <div className="grid grid-cols-[1fr_330px] gap-3">
        <Card>
          <div className="flex justify-between text-[13px]"><span><span className="text-[#7d8fa1]">Cliente</span><br /><b>Padaria Central</b></span><span className="text-right"><span className="text-[#7d8fa1]">Validade</span><br /><b>05/12</b></span></div>
          <div className="mt-4 border-t border-[#eef5fa]">
            {[["Café especial 1kg", "40", "R$ 189,00", "R$ 7.560,00"], ["Filtro de papel nº 103", "60", "R$ 14,90", "R$ 894,00"], ["Xícara 180ml", "48", "R$ 22,00", "R$ 1.056,00"], ["Manutenção de máquina", "1", "R$ 2.890,00", "R$ 2.890,00"]].map(([n, q, u, t], i) => (
              <motion.div key={n} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.1 }} className="grid grid-cols-[1fr_60px_110px_120px] border-b border-[#eef5fa] py-3 text-[13px]">
                <span>{n}</span><span className="text-[#5a6d80]">{q}</span><span className="tabular-nums text-[#5a6d80]">{u}</span><span className="text-right tabular-nums">{t}</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-4 flex justify-end gap-6 text-[14px]"><span className="text-[#7d8fa1]">Total</span><b className="text-[20px]">R$ 12.400,00</b></div>
        </Card>
        <Card delay={0.3}>
          <p className="text-[13px] text-[#7d8fa1]">Status</p>
          <p className="mt-1 text-[18px] font-semibold"><Swap at={2.4} from={<span className={pill("yellow")}>Aprovado pelo cliente</span>} to={<span className={pill("green")}>Virou o pedido #1044</span>} /></p>
          <ul className="mt-5 space-y-2.5 text-[13px]">
            {["Itens copiados para o pedido", "Estoque reservado", "Conta a receber criada", "Cliente avisado"].map((t, i) => (
              <motion.li key={t} initial={{ opacity: 0.25 }} animate={{ opacity: 1 }} transition={{ delay: 2.6 + i * 0.3 }} className="flex items-center gap-2">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 2.6 + i * 0.3, type: "spring" }} className="grid size-5 place-items-center rounded-full bg-[#0f9f6e] text-white"><Check className="size-3" /></motion.span>{t}
              </motion.li>
            ))}
          </ul>
        </Card>
      </div>
      <Cursor d={d} path={[[0, 400, 400], [1.8, 905, 32], [d, 905, 40]]} clicks={[2.2]} />
    </div>
  );
}

function Finance({ d }: { d: number }) {
  return (
    <div className="grid grid-cols-[1fr_380px] gap-3">
      <div>
        <Title sub="Financeiro" t="Lançamentos" action={<Btn primary>Novo lançamento</Btn>} />
        <Card className="p-0">
          {[["Aluguel da loja", "Vence hoje", "− R$ 4.500,00", true], ["Padaria Central · #1043", "Recebido 27/11", "+ R$ 1.890,00", false], ["Fornecedor Torrefação Sul", "Vence 02/12", "− R$ 8.320,00", false], ["Mercado Bom Preço · #1042", "Recebido 26/11", "+ R$ 4.380,00", false], ["Energia elétrica", "Vence 05/12", "− R$ 1.120,00", false], ["Folha de pagamento", "Vence 05/12", "− R$ 18.400,00", false]].map(([n, s, v, hot], i) => (
            <motion.div key={n as string} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07 }}
              className={cn("grid grid-cols-[1.4fr_1fr_140px_110px] items-center border-b border-[#eef5fa] px-4 py-3.5 text-[13px]", hot && "bg-[#fffbea]")}>
              <span className="font-medium">{n as string}</span>
              <span className="text-[#5a6d80]">{hot ? <Swap at={2.1} from={<span className={pill("yellow")}>Vence hoje</span>} to={<span className={pill("green")}>Pago hoje</span>} /> : s as string}</span>
              <span className={cn("tabular-nums", (v as string).startsWith("+") ? "text-[#0f9f6e]" : "")}>{v as string}</span>
              <span className="text-right">{hot ? <Btn press={1.9}>Liquidar</Btn> : null}</span>
            </motion.div>
          ))}
        </Card>
      </div>
      <Card className="mt-[60px]" delay={0.4}>
        <p className="text-[15px] font-semibold">DRE gerencial · novembro</p>
        <ul className="mt-4 space-y-2.5 text-[13.5px]">
          {[["Receita bruta", 184320, ""], ["(−) Deduções", 12900, "−"], ["(−) Custo das vendas", 71600, "−"], ["(−) Despesas operacionais", 52310, "−"]].map(([l, v, sg], i) => (
            <motion.li key={l as string} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.6 + i * 0.25 }} className="flex justify-between border-b border-[#eef5fa] pb-2">
              <span className="text-[#5a6d80]">{l as string}</span><span className="tabular-nums">{sg as string}R$ <Count to={v as number} delay={2.6 + i * 0.25} dur={0.8} /></span>
            </motion.li>
          ))}
        </ul>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 3.8 }} className="mt-4 rounded-lg bg-[#e8f7f1] p-3">
          <p className="text-[12.5px] text-[#0f9f6e]">Resultado do mês</p>
          <p className="text-[26px] font-semibold tracking-[-0.02em] text-[#0f9f6e] tabular-nums"><Count to={47510} prefix="R$ " delay={3.8} /></p>
        </motion.div>
      </Card>
      <Cursor d={d} path={[[0, 300, 500], [1.6, 600, 96], [d, 620, 130]]} clicks={[1.9]} />
    </div>
  );
}

function Stock({ d }: { d: number }) {
  return (
    <div>
      <Title sub="Estoque" t="Saldos por depósito" action={<Btn primary press={1.2}>Transferir</Btn>} />
      <div className="grid grid-cols-[1fr_360px] gap-3">
        <Card className="p-0">
          <div className="grid grid-cols-[1.4fr_110px_110px_110px] border-b border-[#eef5fa] px-4 py-3 text-[12px] font-medium uppercase tracking-[0.08em] text-[#7d8fa1]"><span>Produto</span><span>Matriz</span><span>Loja 2</span><span>Mínimo</span></div>
          {[["Café especial 1kg", 120, 10, 30], ["Filtro de papel nº 103", 860, 240, 200], ["Xícara 180ml", 96, 42, 40], ["Açúcar mascavo 1kg", 64, 18, 20], ["Chocolate 70% 1kg", 38, 6, 10]].map(([n, a, b, m], i) => (
            <div key={n as string} className="grid grid-cols-[1.4fr_110px_110px_110px] items-center border-b border-[#eef5fa] px-4 py-3.5 text-[13px]">
              <span className="font-medium">{n as string}</span>
              <span className="tabular-nums">{i === 0 ? <Count from={120} to={80} delay={2.4} dur={1} /> : a}</span>
              <span className={cn("tabular-nums", (b as number) < (m as number) && i !== 0 && "font-semibold text-[#c20068]")}>{i === 0 ? <Count from={10} to={50} delay={2.4} dur={1} /> : b}</span>
              <span className="text-[#7d8fa1]">{m}</span>
            </div>
          ))}
        </Card>
        <Card delay={0.6}>
          <p className="text-[15px] font-semibold">Transferência</p>
          <p className="mt-1 text-[12.5px] text-[#7d8fa1]">Café especial 1kg · 40 un.</p>
          <div className="relative mt-6 flex items-center justify-between">
            <span className="rounded-lg border border-[#dcebf5] px-3 py-2 text-[13px] font-medium">Matriz</span>
            <div className="relative mx-3 h-px flex-1 bg-[#c3dbeb]">
              {[0, 1, 2].map((k) => (
                <motion.span key={k} className="absolute -top-[4px] size-2 rounded-full bg-[#ff168d]" initial={{ left: "0%", opacity: 0 }} animate={{ left: ["0%", "100%"], opacity: [0, 1, 0] }} transition={{ delay: 1.6 + k * 0.25, duration: 1, repeat: 1, repeatDelay: 0.2 }} />
              ))}
            </div>
            <span className="rounded-lg border border-[#ff168d]/50 bg-[#fff0f7] px-3 py-2 text-[13px] font-medium">Loja 2</span>
          </div>
          <p className="mt-6 text-[12px] font-medium uppercase tracking-[0.12em] text-[#7d8fa1]">Movimentações</p>
          <ul className="mt-2 space-y-2 text-[13px]">
            <motion.li initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3 }} className="flex justify-between rounded-lg bg-[#fff0f7] px-3 py-2"><span>Transferência · Café</span><span className="text-[#c20068]">40 un.</span></motion.li>
            <li className="flex justify-between rounded-lg border border-[#eef5fa] px-3 py-2"><span>Venda #1043 · Café</span><span>−10 un.</span></li>
            <li className="flex justify-between rounded-lg border border-[#eef5fa] px-3 py-2"><span>Compra PC-0212</span><span className="text-[#0f9f6e]">+200 un.</span></li>
          </ul>
        </Card>
      </div>
      <Cursor d={d} path={[[0, 400, 450], [1, 1000, 32], [d, 980, 120]]} clicks={[1.2]} />
    </div>
  );
}

function Purchase({ d }: { d: number }) {
  return (
    <div>
      <Title sub="Compras › Pedidos de compra" t="PC-0213 · Torrefação Sul" action={<Btn primary press={1.6}>Receber mercadoria</Btn>} />
      <div className="grid grid-cols-[1fr_340px] gap-3">
        <Card>
          {[["Café especial 1kg", "120 un.", "R$ 92,00"], ["Café descafeinado 500g", "40 un.", "R$ 58,00"], ["Chocolate 70% 1kg", "30 un.", "R$ 71,00"]].map(([n, q, c], i) => (
            <motion.div key={n} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.1 }} className="grid grid-cols-[1fr_100px_110px] border-b border-[#eef5fa] py-3.5 text-[13.5px]"><span>{n}</span><span className="text-[#5a6d80]">{q}</span><span className="text-right tabular-nums">{c}</span></motion.div>
          ))}
          <p className="mt-4 text-right text-[14px]"><span className="text-[#7d8fa1]">Total </span><b className="text-[19px]">R$ 15.490,00</b></p>
        </Card>
        <Card delay={0.3}>
          <p className="text-[13px] text-[#7d8fa1]">Situação</p>
          <p className="mt-1"><Swap at={1.8} from={<span className={pill("sky")}>Pedido enviado</span>} to={<span className={pill("green")}>Recebido</span>} /></p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.1 }} className="mt-5 space-y-2 text-[13px]">
            <p className="flex items-center gap-2"><Boxes className="size-4 text-[#1c6ea4]" /> +190 unidades no estoque</p>
            <p className="flex items-center gap-2"><Wallet className="size-4 text-[#1c6ea4]" /> Conta a pagar em 30 dias</p>
            <p className="flex items-center gap-2"><Truck className="size-4 text-[#1c6ea4]" /> Fornecedor avaliado</p>
          </motion.div>
        </Card>
      </div>
      <Cursor d={d} path={[[0, 300, 400], [1.3, 960, 32], [d, 950, 100]]} clicks={[1.6]} />
    </div>
  );
}

function Production() {
  return (
    <div>
      <Title sub="Produção" t="OP-0382 · Blend da casa 500g" action={<span className={pill("sky")}>Em produção</span>} />
      <div className="grid grid-cols-[1fr_340px] gap-3">
        <Card>
          <p className="text-[13px] text-[#7d8fa1]">Progresso</p>
          <div className="mt-2 h-4 overflow-hidden rounded-full bg-[#e4f4fe]"><motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#4aa8e0,#ff168d)]" initial={{ width: "8%" }} animate={{ width: "100%" }} transition={{ delay: 0.4, duration: 2.6, ease: "easeInOut" }} /></div>
          <p className="mt-2 text-[24px] font-semibold tabular-nums"><Count from={24} to={300} delay={0.4} dur={2.6} /> <span className="text-[14px] font-normal text-[#7d8fa1]">de 300 pacotes</span></p>
          <p className="mt-5 text-[12px] font-medium uppercase tracking-[0.12em] text-[#7d8fa1]">Ficha técnica · insumos</p>
          {[["Café arábica torrado", "150 kg"], ["Embalagem valvulada 500g", "300 un."], ["Rótulo", "300 un."]].map(([n, q], i) => (
            <div key={n} className="mt-2 flex items-center justify-between rounded-lg border border-[#eef5fa] px-3 py-2.5 text-[13px]">
              <span>{n}</span><span className="flex items-center gap-2 text-[#5a6d80]">{q}<motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2 + i * 0.5, type: "spring" }} className="grid size-5 place-items-center rounded-full bg-[#0f9f6e] text-white"><Check className="size-3" /></motion.span></span>
            </div>
          ))}
        </Card>
        <Card delay={0.3}>
          <p className="text-[15px] font-semibold">Custo calculado</p>
          <p className="mt-3 text-[13px] text-[#7d8fa1]">Custo por pacote</p>
          <p className="text-[28px] font-semibold tabular-nums">R$ <Count to={14} delay={1} />,62</p>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.1 }} className="mt-4 rounded-lg bg-[#e8f7f1] p-3 text-[13px] text-[#0f9f6e]">Ordem concluída · 300 pacotes entraram no estoque</motion.p>
        </Card>
      </div>
    </div>
  );
}

const DAYS = ["Seg 30", "Ter 1", "Qua 2", "Qui 3", "Sex 4"];
const APPTS: [number, number, number, string, string][] = [
  [0, 0, 2, "Revisão · Onix 2021", "sky"], [0, 3, 1, "Troca de óleo", "pink"], [1, 1, 2, "Instalação de máquina", "pink"], [1, 4, 1, "Visita técnica", "sky"],
  [2, 0, 1, "Manutenção preventiva", "sky"], [2, 2, 2, "OS-2210 · Freios", "pink"], [3, 1, 1, "Orçamento no cliente", "sky"], [3, 3, 2, "Treinamento", "sky"], [4, 0, 2, "Entrega técnica", "pink"], [4, 3, 1, "Retorno · Hotel", "sky"],
];
function Agenda() {
  return (
    <div>
      <Title sub="Serviços" t="Agenda da semana" action={<Btn primary>Nova ordem de serviço</Btn>} />
      <Card className="p-0">
        <div className="grid grid-cols-[70px_repeat(5,1fr)] border-b border-[#eef5fa] text-[12.5px] font-medium text-[#5a6d80]">
          <span />{DAYS.map((d) => <span key={d} className="border-l border-[#eef5fa] px-3 py-2.5">{d}</span>)}
        </div>
        <div className="relative grid grid-cols-[70px_repeat(5,1fr)]" style={{ height: 480 }}>
          <div className="text-[11.5px] text-[#7d8fa1]">{["08h", "10h", "12h", "14h", "16h", "18h"].map((h) => <div key={h} className="h-[80px] px-3 pt-1">{h}</div>)}</div>
          {DAYS.map((d, di) => (
            <div key={d} className="relative border-l border-[#eef5fa]">
              {APPTS.filter((a) => a[0] === di).map(([, slot, len, t, tone], k) => (
                <motion.div key={t} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 + (di * 2 + k) * 0.18, type: "spring", stiffness: 260, damping: 20 }}
                  className={cn("absolute inset-x-1.5 rounded-lg p-2 text-[12px] font-medium", tone === "pink" ? "bg-[#fff0f7] text-[#c20068] ring-1 ring-[#ff168d]/30" : "bg-[#e4f4fe] text-[#1c6ea4] ring-1 ring-[#4aa8e0]/30")}
                  style={{ top: slot * 80 + 6, height: len * 80 - 12 }}>
                  {t}
                </motion.div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Team() {
  return (
    <div className="grid grid-cols-[1fr_360px] gap-3">
      <div>
        <Title sub="Equipe" t="Tarefas" action={<Btn primary>Nova tarefa</Btn>} />
        <Card className="p-0">
          {[["Ligar para Hotel Atlântico", "Bruno", true], ["Conferir inventário da Loja 2", "Carla", true], ["Enviar proposta Rede Vila Nova", "Ana", true], ["Renovar contrato de manutenção", "Bruno", false], ["Postar campanha de dezembro", "Carla", false]].map(([t, who, done], i) => (
            <div key={t as string} className="flex items-center gap-3 border-b border-[#eef5fa] px-4 py-3.5 text-[13.5px]">
              <motion.span initial={{ backgroundColor: "#ffffff" }} animate={done ? { backgroundColor: "#0f9f6e" } : undefined} transition={{ delay: 0.8 + i * 0.5 }} className="grid size-5 place-items-center rounded-md border border-[#c3dbeb] text-white"><Check className="size-3.5" /></motion.span>
              <motion.span animate={done ? { opacity: 0.5 } : undefined} transition={{ delay: 0.8 + i * 0.5 }} className="flex-1">{t as string}</motion.span>
              <span className={pill("gray")}>{who as string}</span>
            </div>
          ))}
        </Card>
      </div>
      <Card className="mt-[60px]" delay={0.3}>
        <p className="text-[15px] font-semibold">Meta de vendas · novembro</p>
        <div className="mt-4 flex items-center gap-5">
          <svg viewBox="0 0 120 120" className="size-32 -rotate-90"><circle cx="60" cy="60" r="50" fill="none" stroke="#e4f4fe" strokeWidth="12" /><motion.circle cx="60" cy="60" r="50" fill="none" stroke="#ff168d" strokeWidth="12" strokeLinecap="round" strokeDasharray="314" initial={{ strokeDashoffset: 314 * 0.3 }} animate={{ strokeDashoffset: 314 * 0.12 }} transition={{ delay: 0.8, duration: 2, ease: EASE }} /></svg>
          <div><p className="text-[32px] font-semibold tabular-nums"><Count from={70} to={88} suffix="%" delay={0.8} dur={2} /></p><p className="text-[12.5px] text-[#7d8fa1]">R$ 184 mil de R$ 210 mil</p></div>
        </div>
        <div className="mt-5 space-y-2 text-[13px]">
          {[["AM", "Ana Martins", "Proprietária", "#ff168d"], ["BL", "Bruno Lima", "Gestor", "#4aa8e0"], ["CS", "Carla Souza", "Colaboradora", "#0f2942"]].map(([i, n, r, c]) => (
            <div key={n} className="flex items-center gap-2.5"><span className="grid size-8 place-items-center rounded-full text-[11px] font-semibold text-white" style={{ background: c }}>{i}</span>{n}<span className={cn(pill("gray"), "ml-auto")}>{r}</span></div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Reports({ d }: { d: number }) {
  return (
    <div>
      <Title sub="Relatórios" t="Vendas por período" action={<Btn primary press={2}><Download className="size-4" /> Exportar Excel</Btn>} />
      <div className="grid grid-cols-3 gap-3">
        {[["Faturamento", 184320, "R$ "], ["Ticket médio", 412, "R$ "], ["Pedidos", 447, ""]].map(([l, v, p], i) => (
          <Card key={l as string} delay={0.1 * i}><p className="text-[12.5px] text-[#5a6d80]">{l as string}</p><p className="mt-1 text-[26px] font-semibold tabular-nums"><Count to={v as number} prefix={p as string} delay={0.3} /></p></Card>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Card delay={0.3}>
          <p className="text-[14px] font-semibold">Produtos mais vendidos</p>
          {[["Café especial 1kg", 92], ["Blend da casa 500g", 74], ["Filtro nº 103", 58], ["Xícara 180ml", 41]].map(([n, w], i) => (
            <div key={n as string} className="mt-3 text-[13px]"><div className="flex justify-between"><span>{n as string}</span><span className="text-[#7d8fa1]">{w}%</span></div>
              <div className="mt-1 h-2 rounded-full bg-[#e4f4fe]"><motion.div className="h-full rounded-full bg-[#ff168d]" initial={{ width: 0 }} animate={{ width: `${w}%` }} transition={{ delay: 0.6 + i * 0.12, duration: 0.8, ease: EASE }} /></div></div>
          ))}
        </Card>
        <Card delay={0.4}>
          <p className="text-[14px] font-semibold">Melhores clientes</p>
          {[["Rede Vila Nova", "R$ 74.300"], ["Mercado Bom Preço", "R$ 61.900"], ["Padaria Central", "R$ 38.200"], ["Empório Serra", "R$ 22.450"]].map(([n, v], i) => (
            <motion.div key={n} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 + i * 0.12 }} className="flex justify-between border-b border-[#eef5fa] py-2.5 text-[13px]"><span>{i + 1}. {n}</span><span className="tabular-nums">{v}</span></motion.div>
          ))}
        </Card>
      </div>
      <Cursor d={d} path={[[0, 400, 450], [1.7, 960, 32], [d, 940, 120]]} clicks={[2]} />
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.3, duration: 0.5 }} className="absolute bottom-6 right-6 flex items-center gap-3 rounded-xl border border-[#dcebf5] bg-white p-3.5 shadow-[0_20px_40px_-20px_rgba(15,41,66,0.45)]">
        <span className="grid size-9 place-items-center rounded-lg bg-[#e8f7f1] text-[#0f9f6e]"><FileSpreadsheet className="size-5" /></span>
        <span><span className="block text-[13.5px] font-semibold">vendas-novembro.xlsx</span><span className="block text-[12px] text-[#5a6d80]">Também em PDF e CSV</span></span>
      </motion.div>
    </div>
  );
}

function Security() {
  return (
    <div className="grid grid-cols-[1fr_400px] gap-3">
      <div>
        <Title sub="Configurações" t="Auditoria" action={<span className="flex items-center gap-1.5 text-[13px] text-[#0f9f6e]"><Lock className="size-4" /> Dados isolados por empresa</span>} />
        <Card className="p-0">
          {[["Ana Martins", "alterou o preço de Café especial 1kg", "há 2 min"], ["Bruno Lima", "confirmou o pedido #1044", "há 6 min"], ["Carla Souza", "registrou entrada de 190 un.", "há 12 min"], ["Ana Martins", "convidou Diego como Colaborador", "há 1 h"], ["Sistema", "exportação LGPD solicitada", "ontem"]].map(([w, a, t], i) => (
            <motion.div key={a} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.22 }} className="flex items-center gap-3 border-b border-[#eef5fa] px-4 py-3.5 text-[13px]">
              <ShieldCheck className="size-4 text-[#1c6ea4]" /><span><b className="font-medium">{w}</b> {a}</span><span className="ml-auto text-[#7d8fa1]">{t}</span>
            </motion.div>
          ))}
        </Card>
      </div>
      <Card className="mt-[60px]" delay={0.3}>
        <p className="text-[15px] font-semibold">Suas empresas</p>
        {[["AC", "Aurora Café", "aurora.nexora.app", true], ["OM", "Oficina Max", "oficina-max.nexora.app", false]].map(([i, n, u, on]) => (
          <div key={n as string} className={cn("mt-3 flex items-center gap-3 rounded-lg border p-3", on ? "border-[#ff168d]/40 bg-[#fff0f7]" : "border-[#eef5fa]")}>
            <span className="grid size-9 place-items-center rounded-lg bg-[#0f2942] text-[12px] font-semibold text-white">{i as string}</span>
            <span><span className="block text-[13.5px] font-medium">{n as string}</span><span className="block font-mono text-[11.5px] text-[#7d8fa1]">{u as string}</span></span>
            {on && <Check className="ml-auto size-4 text-[#ff168d]" />}
          </div>
        ))}
        <p className="mt-5 text-[12px] font-medium uppercase tracking-[0.12em] text-[#7d8fa1]">Papéis</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{["Proprietário", "Administrador", "Gestor", "Colaborador", "Leitura"].map((r, i) => <motion.span key={r} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.4 + i * 0.12, type: "spring" }} className={pill(i === 0 ? "pink" : "sky")}>{r}</motion.span>)}</div>
      </Card>
    </div>
  );
}

function Marketing() {
  return (
    <div>
      <Title sub="Marketing" t="Campanhas" action={<Btn primary>Nova campanha</Btn>} />
      <div className="grid grid-cols-3 gap-3">
        {[["Natal Aurora", "WhatsApp + Instagram", 1240, 18], ["Clientes inativos", "E-mail", 380, 9], ["Lançamento Blend", "Instagram", 2100, 24]].map(([n, ch, reach, conv], i) => (
          <Card key={n as string} delay={0.12 * i}>
            <Megaphone className="size-5 text-[#ff168d]" />
            <p className="mt-3 text-[16px] font-semibold">{n as string}</p><p className="text-[12.5px] text-[#7d8fa1]">{ch as string}</p>
            <div className="mt-4 flex justify-between text-[13px]"><span>Alcance</span><b className="tabular-nums"><Count to={reach as number} delay={0.5 + i * 0.15} /></b></div>
            <div className="mt-2 flex justify-between text-[13px]"><span>Vendas geradas</span><b className="tabular-nums text-[#0f9f6e]"><Count to={conv as number} delay={0.6 + i * 0.15} /></b></div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// roteiro
// ---------------------------------------------------------------------------
export const SCENES: Scene[] = [
  { key: "painel", nav: "Painel", title: "Painel", caption: "Tudo o que importa hoje, em uma tela.", d: 6, cam: [[1.75, 470, 230], [1.75, 470, 230], FULL, FULL], Body: Dashboard },
  { key: "funil", nav: "CRM", title: "Funil de vendas", caption: "Arraste a oportunidade. O funil se atualiza.", d: 6, cam: [[1.45, 520, 330], [1.45, 820, 330], [1.2, 900, 360], FULL], Body: Funnel },
  { key: "clientes", nav: "CRM", title: "Clientes e histórico", caption: "Cada ligação, reunião e WhatsApp registrado.", d: 5, cam: [FULL, [1.5, 1040, 420], [1.5, 1040, 420]], Body: Customers },
  { key: "vendas", nav: "Vendas", title: "Orçamento vira pedido", caption: "Um clique: itens, estoque e cobrança prontos.", d: 5, cam: [FULL, [1.35, 1000, 260], [1.35, 1000, 330]], Body: QuoteToOrder },
  { key: "financeiro", nav: "Financeiro", title: "Financeiro e DRE", caption: "Contas a pagar e receber, resultado do mês.", d: 6, cam: [[1.4, 600, 260], [1.4, 600, 260], [1.45, 1060, 420], [1.45, 1060, 460]], Body: Finance },
  { key: "estoque", nav: "Estoque", title: "Estoque por depósito", caption: "Transferências e alertas de reposição.", d: 5, cam: [FULL, [1.4, 1040, 330], [1.4, 1040, 380]], Body: Stock },
  { key: "compras", nav: "Compras", title: "Compras", caption: "Recebeu a mercadoria? O estoque já sabe.", d: 4, cam: [FULL, [1.4, 1020, 300]], Body: Purchase },
  { key: "producao", nav: "Produção", title: "Produção", caption: "Ficha técnica, consumo de insumos e custo real.", d: 4.5, cam: [[1.35, 560, 300], FULL], Body: Production },
  { key: "agenda", nav: "Serviços", title: "Agenda de serviços", caption: "Ordens de serviço organizadas na semana.", d: 5, cam: [[1.5, 420, 380], [1.5, 900, 380], FULL], Body: Agenda },
  { key: "equipe", nav: "Tarefas", title: "Tarefas e metas", caption: "Equipe alinhada, metas acompanhadas.", d: 4.5, cam: [FULL, [1.45, 1040, 330]], Body: Team },
  { key: "marketing", nav: "Marketing", title: "Campanhas", caption: "Quem foi alcançado e quanto vendeu.", d: 4, cam: [[1.3, 640, 330], FULL], Body: Marketing },
  { key: "relatorios", nav: "Relatórios", title: "Relatórios", caption: "Exporte para Excel, PDF ou CSV.", d: 4.5, cam: [FULL, [1.3, 900, 300], FULL], Body: Reports },
  { key: "seguranca", nav: "Painel", title: "Segurança e várias empresas", caption: "Auditoria, papéis e dados isolados.", d: 5, cam: [[1.35, 560, 330], [1.4, 1040, 380], FULL], Body: Security },
];
export const REEL_DURATION = SCENES.reduce((a, s) => a + s.d, 0);

const NAV = [
  [LayoutGrid, "Painel"], [Users, "CRM"], [ShoppingBag, "Vendas"], [Megaphone, "Marketing"], [Wallet, "Financeiro"], [Boxes, "Estoque"], [Truck, "Compras"],
  [Factory, "Produção"], [Wrench, "Serviços"], [ListChecks, "Tarefas"], [IdCard, "Pessoas"], [ChartColumn, "Relatórios"],
] as const;

export function ProductReel({ className, captions = true, sceneIndex }: { className?: string; captions?: boolean; sceneIndex?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const reduce = useReducedMotion();
  const inView = useInView(box, { margin: "100px" });
  const [own, setI] = useState(0);
  const controlled = sceneIndex !== undefined;
  const i = controlled ? sceneIndex % SCENES.length : own;
  const [cycle, setCycle] = useState(0);
  const scene = SCENES[i];

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / REEL_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (controlled || reduce || !inView) return;
    const t = setTimeout(() => { if (i + 1 >= SCENES.length) setCycle((c) => c + 1); setI((i + 1) % SCENES.length); }, scene.d * 1000);
    return () => clearTimeout(t);
  }, [i, reduce, inView, scene.d, controlled]);

  const cams = scene.cam.map(camTo);
  const Body = scene.Body;

  return (
    <div ref={box} className={cn("relative w-full", className)} style={{ height: REEL_H * scale }} aria-hidden>
      <div className="absolute left-0 top-0 origin-top-left overflow-hidden rounded-[18px] bg-[#f3faff] font-sans text-[#0f2942]" style={{ width: REEL_W, height: REEL_H, transform: `scale(${scale})` }}>
        {/* câmera */}
        <motion.div key={`${cycle}-${i}-cam`} className="absolute inset-0 origin-top-left"
          initial={reduce ? false : cams[0]}
          animate={reduce ? { scale: 1, x: 0, y: 0 } : { scale: cams.map((c) => c.scale), x: cams.map((c) => c.x), y: cams.map((c) => c.y) }}
          transition={{ duration: scene.d, ease: [0.65, 0, 0.35, 1] }}>
          <div className="flex h-9 items-center gap-2 border-b border-[#dcebf5] bg-white px-4">
            {[0, 1, 2].map((k) => <span key={k} className="size-3 rounded-full bg-[#dcebf5]" />)}
            <span className="ml-4 rounded-md bg-[#f3faff] px-3 py-1 font-mono text-[12px] text-[#7d8fa1]">aurora.nexora.app/app/{scene.key}</span>
          </div>
          <div className="flex h-[764px]">
            <aside className="flex shrink-0 flex-col border-r border-[#dcebf5] bg-[#e4f4fe] px-3 py-4" style={{ width: SIDE }}>
              <div className="mb-5 flex items-center gap-2 px-2">
                <span className="grid size-7 place-items-center rounded-lg bg-[#0f2942]"><span className="size-2 rounded-full bg-[#ff168d]" /></span>
                <span className="text-[15px] font-semibold tracking-[0.14em]">NEXORA</span>
              </div>
              {NAV.map(([I, l]) => {
                const on = l === scene.nav;
                return (
                  <div key={l} className={cn("relative mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[14px]", on ? "font-medium" : "text-[#5a6d80]")}>
                    {on && <motion.span layoutId="reel-nav" className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ duration: 0.5, ease: EASE }} />}
                    <I className={cn("relative size-[17px]", on && "text-[#ff168d]")} /><span className="relative">{l}</span>
                  </div>
                );
              })}
            </aside>
            <main className="relative min-w-0 flex-1">
              <div className="flex h-14 items-center border-b border-[#dcebf5] bg-white px-7">
                <span className="grid size-7 place-items-center rounded-md bg-[#0f2942] text-[11px] font-semibold text-white">AC</span>
                <span className="ml-2.5 text-[14px] font-medium">Aurora Café</span>
                <Bell className="ml-auto size-[18px] text-[#5a6d80]" />
                <span className="ml-5 grid size-8 place-items-center rounded-full bg-[#ff168d] text-[12px] font-semibold text-white">MS</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={`${cycle}-${i}`} className="relative h-[708px] p-7"
                  initial={reduce ? false : { opacity: 0, scale: 0.97, filter: "blur(6px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 1.03, filter: "blur(6px)", transition: { duration: 0.3 } }}
                  transition={{ duration: 0.5, ease: EASE }}>
                  <Body d={scene.d} />
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </motion.div>

        {captions && (
          <>
            {/* barra de progresso */}
            <div className="absolute inset-x-5 top-12 z-40 flex gap-1.5">
              {SCENES.map((s, k) => (
                <span key={s.key} className="h-[5px] flex-1 overflow-hidden rounded-full bg-[#0f2942]/12">
                  {k < i && <span className="block h-full w-full bg-[#ff168d]" />}
                  {k === i && <motion.span key={`${cycle}-${i}`} className="block h-full bg-[#ff168d]" initial={{ width: "0%" }} animate={{ width: reduce ? "100%" : "100%" }} transition={{ duration: reduce ? 0 : s.d, ease: "linear" }} />}
                </span>
              ))}
            </div>
            {/* legenda */}
            <AnimatePresence mode="wait">
              <motion.div key={`cap-${cycle}-${i}`} className="absolute bottom-7 right-7 z-40 max-w-[520px] rounded-2xl bg-[#0f2942]/92 px-6 py-4 text-white shadow-[0_30px_60px_-20px_rgba(15,41,66,0.6)] backdrop-blur"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5, ease: EASE, delay: 0.3 }}>
                <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#ff8ac4]">{String(i + 1).padStart(2, "0")} / {SCENES.length}</p>
                <p className="mt-1 text-[26px] font-semibold tracking-[-0.02em]">{scene.title}</p>
                <p className="mt-0.5 text-[16px] text-white/75">{scene.caption}</p>
              </motion.div>
            </AnimatePresence>
          </>
        )}
      </div>
      {/* trocar de cena pela barra */}
      {captions && (
        <div className="absolute inset-x-0 z-50 flex gap-[3px] px-[1.6%]" style={{ top: 40 * scale, height: 22 * scale }}>
          {SCENES.map((s, k) => (
            <button key={s.key} type="button" tabIndex={-1} className="h-full flex-1 cursor-pointer" aria-label={s.title} onClick={() => setI(k)} />
          ))}
        </div>
      )}
    </div>
  );
}
