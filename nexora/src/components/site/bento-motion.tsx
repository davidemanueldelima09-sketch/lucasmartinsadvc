"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Barras que crescem ao entrar na tela, em ondas. */
export function GrowBars({ data }: { data: number[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className="mt-8 flex h-24 items-end gap-1.5" aria-hidden>
      {data.map((h, i) => (
        <div key={i} className="flex h-full flex-1 items-end gap-[3px]">
          {[h, h * 0.62].map((v, k) => (
            <motion.span
              key={k}
              className={cn("w-1/2 rounded-t-[4px]", k === 0 ? "bg-[var(--chart-1)]" : "bg-[var(--chart-2)]")}
              initial={reduce ? false : { height: "0%" }}
              animate={inView || reduce ? { height: `${v}%` } : { height: "0%" }}
              transition={{ duration: 0.9, ease: EASE, delay: i * 0.07 + k * 0.05 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Fluxo pedido → estoque → financeiro: cada etapa acende em sequência. */
export function FlowSteps({ steps }: { steps: string[] }) {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setOn((n) => (n + 1) % (steps.length + 1)), 1100);
    return () => clearInterval(t);
  }, [reduce, steps.length]);
  return (
    <div className="mt-10 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-0">
      {steps.map((t, i) => {
        const lit = reduce || i < on;
        return (
          <div key={t} className="flex items-center sm:flex-1 sm:last:flex-none">
            <motion.div
              animate={{ scale: lit ? 1 : 0.97 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 shadow-card transition-colors duration-500 sm:block sm:w-auto",
                lit ? "border-[#ff168d]/50 bg-primary-soft" : "border-border bg-background",
              )}
            >
              <p className={cn("font-mono text-[10.5px] uppercase tracking-[0.14em] transition-colors", lit ? "text-[#ff168d]" : "text-subtle")}>0{i + 1}</p>
              <p className="text-[13.5px] font-medium sm:mt-1 sm:whitespace-nowrap">{t}</p>
              <span className={cn("ml-auto grid size-5 place-items-center rounded-full text-[11px] text-white transition-all sm:hidden", lit ? "bg-[#ff168d]" : "bg-border-strong")}>✓</span>
            </motion.div>
            {i < steps.length - 1 && (
              <div className="relative mx-2 hidden h-px flex-1 bg-border-strong sm:block">
                <motion.span
                  className="absolute inset-y-0 left-0 bg-[#ff168d]"
                  animate={{ width: reduce || on > i + 1 ? "100%" : "0%" }}
                  transition={{ duration: 0.6, ease: EASE }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Pergunta e resposta da IA digitadas ao aparecer na tela. */
export function TypedAnswer({ question, answer }: { question: string; answer: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  const done = reduce || n >= answer.length;
  useEffect(() => {
    if (!inView || reduce) return;
    let i = 0;
    const start = setTimeout(() => {
      const t = setInterval(() => {
        i += 2;
        setN(i);
        if (i >= answer.length) clearInterval(t);
      }, 28);
    }, 700);
    return () => clearTimeout(start);
  }, [inView, reduce, answer.length]);
  return (
    <div ref={ref} className="relative">
      <motion.p
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={inView || reduce ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5, ease: EASE }}
        className="mt-3 rounded-2xl rounded-tl-sm border border-navy/12 bg-white/70 px-4 py-3 text-[13.5px] text-navy/85"
      >
        “{question}”
      </motion.p>
      <p className="ml-6 mt-2 min-h-[4.2em] rounded-2xl rounded-tr-sm border border-[#4aa8e0]/40 bg-[#4aa8e0]/15 px-4 py-3 text-[13px] leading-snug text-navy/90">
        {reduce ? answer : answer.slice(0, n)}
        {!done && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-navy/60" />}
        <span className="sr-only">{answer}</span>
      </p>
    </div>
  );
}

const DOMAINS = ["aurora", "padaria-sol", "oficina-max", "clinica-vida"];

/** Endereço próprio: o subdomínio vai sendo digitado e trocado. */
export function CyclingDomain() {
  const reduce = useReducedMotion();
  const [k, setK] = useState(0);
  const [len, setLen] = useState(DOMAINS[0].length);
  const [del, setDel] = useState(false);
  useEffect(() => {
    if (reduce) return;
    const word = DOMAINS[k];
    const t = setTimeout(() => {
      if (!del && len < word.length) setLen(len + 1);
      else if (!del) setDel(true);
      else if (len > 0) setLen(len - 1);
      else { setDel(false); setK((k + 1) % DOMAINS.length); }
    }, !del && len === word.length ? 1600 : del ? 45 : 85);
    return () => clearTimeout(t);
  }, [k, len, del, reduce]);
  return (
    <div className="mt-8 flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 font-mono text-[12.5px] shadow-card" aria-hidden>
      <Lock className="size-3.5 shrink-0 text-success" />
      <span className="truncate"><span className="text-primary-ink">{DOMAINS[k].slice(0, len)}</span><span className="-mx-px inline-block h-[1.05em] w-[1.5px] translate-y-[2px] animate-pulse bg-primary" /><span className="text-muted">.nexora.app</span></span>
    </div>
  );
}
