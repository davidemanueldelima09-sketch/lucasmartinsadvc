"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from "motion/react";
import { Bell, Boxes, ChartColumn, Check, LayoutGrid, ShoppingBag, ShoppingCart, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/**
 * "Filme" do produto: o painel do NEXORA reproduzido em HTML e animado como um vídeo
 * (cursor cria um pedido, indicadores sobem, estoque baixa, PIX chega). Canvas virtual 1280×800
 * escalado ao contêiner — nítido em qualquer tela, sem arquivo de vídeo. Dados ilustrativos.
 */
const W = 1280;
const H = 800;
const EASE = [0.22, 1, 0.36, 1] as const;

// Linha do tempo: [passo, duração em ms]
const STEPS = [1400, 1100, 900, 1300, 1000, 900, 1700, 1500, 1600, 2200] as const;

const POS: Record<string, [number, number]> = {
  rest: [760, 520],
  newOrder: [1188, 146],
  confirm: [1128, 742],
  stock: [1040, 470],
};

function Count({ value, prefix = "", decimals = 0 }: { value: number; prefix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = (v: number) => prefix + v.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const c = animate(prev.current, value, { duration: 1.1, ease: EASE, onUpdate: (v) => (el.textContent = fmt(v)) });
    prev.current = value;
    return () => c.stop();
  }, [value, prefix, decimals]);
  return <span ref={ref}>{prefix + value.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>;
}

const NAV = [
  [LayoutGrid, "Painel"], [Users, "CRM"], [ShoppingBag, "Vendas"], [Wallet, "Financeiro"], [Boxes, "Estoque"], [ShoppingCart, "Compras"], [ChartColumn, "Relatórios"],
] as const;
const BARS = [38, 44, 41, 52, 48, 57, 61, 55, 66, 72, 69, 78];
const ORDERS = [
  ["#1042", "Mercado Bom Preço", "R$ 4.380,00", "Confirmado"],
  ["#1041", "Empório Serra", "R$ 1.912,00", "Entregue"],
  ["#1040", "Café da Praça", "R$ 948,00", "Entregue"],
  ["#1039", "Rede Vila Nova", "R$ 9.245,00", "Confirmado"],
];

export function ProductFilm({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const reduce = useReducedMotion();
  const inView = useInView(box, { margin: "100px" });
  const [step, setStep] = useState(0);
  const [loop, setLoop] = useState(0);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || !inView) return;
    const t = setTimeout(() => {
      if (step + 1 >= STEPS.length) { setStep(0); setLoop((l) => l + 1); }
      else setStep(step + 1);
    }, STEPS[step]);
    return () => clearTimeout(t);
  }, [step, reduce, inView]);

  const s = reduce ? 8 : step;
  const sheetOpen = s >= 2 && s <= 4;
  const created = s >= 5;
  const pix = s >= 7;
  const cursor = s <= 0 ? POS.rest : s === 1 || s === 2 ? POS.newOrder : s === 3 || s === 4 ? POS.confirm : s === 6 ? POS.stock : POS.rest;
  const clicking = s === 2 || s === 5;
  const revenue = 184320 + (created ? 1890 : 0);
  const receivable = 41200 + (created ? 1890 : 0) - (pix ? 1890 : 0);
  const cash = 86910 + (pix ? 1890 : 0);
  const stock = created ? 3 : 13;

  return (
    <div ref={box} className={cn("relative w-full", className)} style={{ height: H * scale }} aria-hidden>
      <div
        key={loop}
        className="absolute left-0 top-0 origin-top-left overflow-hidden rounded-[18px] bg-[#f3faff] font-sans text-[#0f2942]"
        style={{ width: W, height: H, transform: `scale(${scale})` }}
      >
        {/* janela */}
        <div className="flex h-9 items-center gap-2 border-b border-[#dcebf5] bg-white px-4">
          {[0, 1, 2].map((i) => <span key={i} className="size-3 rounded-full bg-[#dcebf5]" />)}
          <span className="ml-4 rounded-md bg-[#f3faff] px-3 py-1 font-mono text-[12px] text-[#7d8fa1]">aurora.nexora.app/app</span>
        </div>

        <div className="flex h-[764px]">
          {/* sidebar */}
          <aside className="flex w-[220px] shrink-0 flex-col border-r border-[#dcebf5] bg-[#e4f4fe] px-3 py-4">
            <div className="mb-6 flex items-center gap-2 px-2">
              <span className="grid size-7 place-items-center rounded-lg bg-[#0f2942]"><span className="size-2 rounded-full bg-[#ff168d]" /></span>
              <span className="text-[15px] font-semibold tracking-[0.14em]">NEXORA</span>
            </div>
            {NAV.map(([I, l], i) => (
              <div key={l} className={cn("mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px]", i === 0 ? "bg-white font-medium shadow-sm" : "text-[#5a6d80]")}>
                <I className={cn("size-[17px]", i === 0 && "text-[#ff168d]")} />{l}
                {l === "Estoque" && created && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="ml-auto rounded-full bg-[#ff168d] px-1.5 text-[10px] font-semibold text-white">1</motion.span>}
              </div>
            ))}
            <div className="mt-auto rounded-xl border border-[#0f2942]/10 bg-white/70 p-3">
              <div className="flex justify-between text-[12px]"><span className="text-[#5a6d80]">Plano</span><span className="font-semibold">Pro</span></div>
              <div className="mt-2 h-1 rounded-full bg-[#0f2942]/10"><div className="h-full w-full rounded-full bg-[#ff168d]" /></div>
            </div>
          </aside>

          {/* conteúdo */}
          <main className="relative min-w-0 flex-1">
            <div className="flex h-14 items-center border-b border-[#dcebf5] bg-white px-7">
              <span className="grid size-7 place-items-center rounded-md bg-[#0f2942] text-[11px] font-semibold text-white">AC</span>
              <span className="ml-2.5 text-[14px] font-medium">Aurora Café</span>
              <span className="ml-auto relative"><Bell className="size-[18px] text-[#5a6d80]" />{pix && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-[#ff168d]" />}</span>
              <span className="ml-5 grid size-8 place-items-center rounded-full bg-[#ff168d] text-[12px] font-semibold text-white">MS</span>
            </div>

            <div className="space-y-4 p-7">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[12.5px] text-[#7d8fa1]">sábado, 28 de novembro</p>
                  <p className="text-[24px] font-semibold tracking-[-0.02em]">Boa tarde, Marina</p>
                </div>
                <div className="flex gap-2">
                  <span className="rounded-lg border border-[#dcebf5] bg-white px-4 py-2 text-[13.5px]">Novo lançamento</span>
                  <motion.span animate={{ scale: s === 2 ? 0.94 : 1 }} className="rounded-lg bg-[#ff168d] px-4 py-2 text-[13.5px] font-medium text-white shadow-[0_8px_20px_-8px_rgba(255,22,141,0.8)]">Novo pedido</motion.span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {[
                  ["Faturamento do mês", revenue, "+12,4%", created],
                  ["Despesas do mês", 97410, "−3,1%", false],
                  ["A receber", receivable, "3 vencendo", created || pix],
                  ["Saldo em caixa", cash, "conta principal", pix],
                ].map(([l, v, h, hot]) => (
                  <div key={l as string} className={cn("rounded-xl border bg-white p-4 transition-colors duration-700", hot ? "border-[#ff168d]/40" : "border-[#dcebf5]")}>
                    <p className="text-[12.5px] text-[#5a6d80]">{l as string}</p>
                    <p className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em] tabular-nums"><Count value={v as number} prefix="R$ " /></p>
                    <p className="mt-1 text-[11.5px] text-[#7d8fa1]">{h as string}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-[1.75fr_1fr] gap-3">
                <div className="rounded-xl border border-[#dcebf5] bg-white p-4">
                  <div className="flex justify-between">
                    <p className="text-[14px] font-semibold">Receitas x despesas</p>
                    <span className="flex gap-3 text-[11.5px] text-[#7d8fa1]"><span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[#ff168d]" />Receitas</span><span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[#4aa8e0]" />Despesas</span></span>
                  </div>
                  <div className="mt-4 flex h-[150px] items-end gap-2.5">
                    {BARS.map((h, i) => {
                      const last = i === BARS.length - 1;
                      return (
                        <div key={i} className="flex h-full flex-1 items-end gap-1">
                          <motion.span className="w-1/2 rounded-t bg-[#ff168d]" animate={{ height: `${last && pix ? h + 14 : h}%` }} transition={{ duration: 0.9, ease: EASE }} />
                          <span className="w-1/2 rounded-t bg-[#4aa8e0]" style={{ height: `${h * 0.62}%` }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="rounded-xl border border-[#dcebf5] bg-white p-4">
                  <p className="text-[14px] font-semibold">Estoque</p>
                  <ul className="mt-3 space-y-2 text-[13px]">
                    {[["Café especial 1kg", stock, 5], ["Filtro de papel", 128, 40], ["Xícara 180ml", 42, 20]].map(([n, q, min]) => {
                      const low = (q as number) < (min as number);
                      return (
                        <motion.li key={n as string} animate={{ scale: s === 6 && low ? 1.03 : 1 }} className={cn("flex items-center justify-between rounded-lg border px-3 py-2.5 transition-colors duration-500", low ? "border-[#ff168d]/40 bg-[#fff0f7]" : "border-[#dcebf5]")}>
                          <span className="flex items-center gap-2"><span className={cn("size-2 rounded-full", low ? "bg-[#ff168d]" : "bg-[#0f9f6e]")} />{n as string}</span>
                          <span className={cn("tabular-nums", low ? "font-semibold text-[#c20068]" : "text-[#5a6d80]")}><Count value={q as number} /> un.{low && " · repor"}</span>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-[#dcebf5] bg-white p-4">
                <p className="text-[14px] font-semibold">Últimos pedidos</p>
                <ul className="mt-2">
                  <AnimatePresence initial={false}>
                    {[...(created ? [["#1043", "Padaria Central", "R$ 1.890,00", pix ? "Pago" : "Confirmado"]] : []), ...ORDERS].slice(0, 4).map(([n, c, v, st]) => (
                      <motion.li key={n} layout initial={{ opacity: 0, y: -16, backgroundColor: "#fff0f7" }} animate={{ opacity: 1, y: 0, backgroundColor: "#ffffff" }} exit={{ opacity: 0 }}
                        transition={{ duration: 0.6, ease: EASE, backgroundColor: { duration: 2.2 } }}
                        className="grid grid-cols-[80px_1fr_140px_120px] items-center border-t border-[#eef5fa] px-1 py-2.5 text-[13px]">
                        <span className="font-mono text-[#7d8fa1]">{n}</span><span className="font-medium">{c}</span><span className="tabular-nums">{v}</span>
                        <span className={cn("w-fit rounded-full px-2 py-0.5 text-[11.5px] font-medium", st === "Pago" ? "bg-[#e8f7f1] text-[#0f9f6e]" : st === "Confirmado" ? "bg-[#e4f4fe] text-[#1c6ea4]" : "bg-[#f3faff] text-[#5a6d80]")}>{st}</span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            </div>

            {/* painel lateral: novo pedido */}
            <AnimatePresence>
              {sheetOpen && (
                <>
                  <motion.div className="absolute inset-0 bg-[#0f2942]/15" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
                  <motion.div className="absolute inset-y-0 right-0 flex w-[420px] flex-col bg-white p-6 shadow-[-30px_0_60px_-30px_rgba(15,41,66,0.4)]"
                    initial={{ x: 440 }} animate={{ x: 0 }} exit={{ x: 440 }} transition={{ duration: 0.55, ease: EASE }}>
                    <p className="text-[18px] font-semibold">Novo pedido</p>
                    <p className="mt-4 text-[12.5px] font-medium text-[#5a6d80]">Cliente</p>
                    <div className="mt-1.5 rounded-lg border border-[#ff168d]/50 px-3 py-2.5 text-[14px] ring-[3px] ring-[#ff168d]/10">
                      <Typed text="Padaria Central" />
                    </div>
                    <p className="mt-5 text-[12.5px] font-medium text-[#5a6d80]">Itens</p>
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="mt-1.5 flex items-center justify-between rounded-lg border border-[#dcebf5] px-3 py-2.5 text-[14px]">
                      <span>Café especial 1kg</span><span className="text-[#5a6d80]">10 × R$ 189,00</span>
                    </motion.div>
                    <div className="mt-auto border-t border-[#dcebf5] pt-4">
                      <div className="flex justify-between text-[14px]"><span className="text-[#5a6d80]">Total</span><span className="text-[20px] font-semibold">R$ 1.890,00</span></div>
                      <motion.div animate={{ scale: s === 4 ? 0.95 : 1 }} className="mt-4 rounded-lg bg-[#ff168d] py-3 text-center text-[14.5px] font-medium text-white">Confirmar pedido</motion.div>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* avisos */}
            <div className="absolute bottom-6 right-6 space-y-2">
              <AnimatePresence>
                {created && s <= 7 && (
                  <Toast key="ok" tone="ok" title="Pedido #1043 confirmado" text="Estoque baixado e conta a receber criada." />
                )}
                {pix && (
                  <Toast key="pix" tone="pix" title="PIX recebido · R$ 1.890,00" text="Padaria Central · pedido #1043" />
                )}
              </AnimatePresence>
            </div>
          </main>
        </div>

        {/* cursor */}
        {!reduce && (
          <motion.div className="pointer-events-none absolute left-0 top-0 z-20" initial={false} animate={{ x: cursor[0], y: cursor[1] }} transition={{ duration: 0.9, ease: [0.45, 0, 0.2, 1] }}>
            <AnimatePresence>{clicking && <motion.span key={s} className="absolute -left-4 -top-4 size-8 rounded-full bg-[#ff168d]/30" initial={{ scale: 0.2, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} />}</AnimatePresence>
            <svg width="22" height="26" viewBox="0 0 22 26" className="drop-shadow-[0_4px_8px_rgba(15,41,66,0.35)]"><path d="M2 2l17 10.5-7.6 1.6L8 22z" fill="#0f2942" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 45);
    return () => clearInterval(t);
  }, [text]);
  return <span>{text.slice(0, n)}<span className="ml-px inline-block h-[1em] w-[1.5px] translate-y-[2px] animate-pulse bg-[#0f2942]" /></span>;
}

function Toast({ title, text, tone }: { title: string; text: string; tone: "ok" | "pix" }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.5, ease: EASE }}
      className="flex w-[330px] items-start gap-3 rounded-xl border border-[#dcebf5] bg-white p-3.5 shadow-[0_20px_40px_-20px_rgba(15,41,66,0.45)]">
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-white", tone === "pix" ? "bg-[#ff168d]" : "bg-[#0f9f6e]")}><Check className="size-4" /></span>
      <span><span className="block text-[13.5px] font-semibold">{title}</span><span className="block text-[12px] text-[#5a6d80]">{text}</span></span>
    </motion.div>
  );
}
