"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Check, Store, Stethoscope, Factory, Users, Wallet, Boxes, ShoppingBag, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const STEPS = [
  { n: "01", title: "Conte qual é o seu negócio", text: "Comércio, clínica, oficina, indústria, restaurante, construtora… Cada segmento chega com sua própria configuração." },
  { n: "02", title: "Revise os módulos recomendados", text: "Os essenciais do segmento já vêm marcados. O restante você liga só se quiser — nada muda sem a sua confirmação." },
  { n: "03", title: "Opere com a equipe toda", text: "Convide pessoas com papéis e permissões. Cada empresa tem seu ambiente isolado e o próprio endereço de acesso." },
];

function Visual({ index }: { index: number }) {
  if (index === 0) {
    const segs = [[Store, "Comércio e varejo"], [Stethoscope, "Clínicas e saúde"], [Factory, "Indústria"]] as const;
    return (
      <div className="space-y-2.5">
        {segs.map(([I, l], i) => (
          <div key={l} className={cn("flex items-center gap-3 rounded-xl border px-4 py-3.5", i === 0 ? "border-[#ff168d]/60 bg-[#ff168d]/10" : "border-white/10 bg-white/[0.03]")}>
            <span className={cn("grid size-9 place-items-center rounded-lg", i === 0 ? "bg-[#ff168d] text-white" : "bg-white/[0.06] text-white/70")}><I className="size-[18px]" /></span>
            <span className="text-[14px] text-white/85">{l}</span>
            {i === 0 && <Check className="ml-auto size-4 text-[#ff168d]" />}
          </div>
        ))}
      </div>
    );
  }
  if (index === 1) {
    const mods = [[Users, "CRM", true], [ShoppingBag, "Vendas", true], [Wallet, "Financeiro", true], [Boxes, "Estoque", true], [Sparkles, "NEXORA AI", false]] as const;
    return (
      <div className="grid grid-cols-2 gap-2.5">
        {mods.map(([I, l, on]) => (
          <div key={l} className={cn("flex items-center gap-2.5 rounded-xl border px-3.5 py-3", on ? "border-white/15 bg-white/[0.06]" : "border-dashed border-white/15")}>
            <I className={cn("size-4", l === "NEXORA AI" ? "text-[#b77cf5]" : "text-white/75")} />
            <span className="text-[13px] text-white/85">{l}</span>
            <span className={cn("ml-auto grid size-4 place-items-center rounded-full border", on ? "border-[#ff168d] bg-[#ff168d]" : "border-white/25")}>{on && <Check className="size-2.5 text-white" />}</span>
          </div>
        ))}
        <p className="col-span-2 mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-white/35">Essenciais marcados · você confirma</p>
      </div>
    );
  }
  const team = [["AM", "Ana Martins", "Proprietária", "#ff168d"], ["BL", "Bruno Lima", "Gestor", "#852bde"], ["CS", "Carla Souza", "Colaboradora", "#3a3a42"]] as const;
  return (
    <div className="space-y-2.5">
      {team.map(([i, n, r, c]) => (
        <div key={n} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="grid size-9 place-items-center rounded-full text-[12px] font-semibold text-white" style={{ background: c }}>{i}</span>
          <span className="text-[14px] text-white/85">{n}</span>
          <span className="ml-auto rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] text-white/55">{r}</span>
        </div>
      ))}
      <p className="pt-1 font-mono text-[12px] text-white/40">aurora.nexora.app</p>
    </div>
  );
}

function Step({ step, index, onActive, active }: { step: (typeof STEPS)[number]; index: number; onActive: (i: number) => void; active: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { margin: "-45% 0px -45% 0px" });
  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);
  return (
    <li ref={ref} className="flex min-h-0 flex-col justify-center py-8 lg:min-h-[52vh]">
      <span className={cn("font-mono text-[13px] transition-colors duration-500", active ? "text-[#ff168d]" : "text-white/30")}>{step.n}</span>
      <h3 className={cn("font-display mt-3 text-[30px] font-semibold leading-[1.05] tracking-[-0.035em] transition-colors duration-500 sm:text-[40px]", active ? "text-white" : "text-white/30")}>
        {step.title}
      </h3>
      <p className={cn("mt-4 max-w-md text-[16px] leading-relaxed transition-colors duration-500", active ? "text-white/65" : "text-white/25")}>{step.text}</p>
      <div className="mt-8 lg:hidden"><Visual index={index} /></div>
    </li>
  );
}

/** "Como funciona" com narrativa de rolagem: visual fixo à esquerda, etapas à direita. */
export function HowItWorks() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
      <div className="hidden lg:block">
        <div className="sticky top-28">
          <div className="glass-panel relative overflow-hidden rounded-3xl p-7">
            <div className="mb-6 flex items-center gap-1.5">
              {STEPS.map((s, i) => (
                <span key={s.n} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.span
                    className="block h-full rounded-full bg-[#ff168d]"
                    initial={false}
                    animate={{ width: i <= active ? "100%" : "0%" }}
                    transition={{ duration: reduce ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
              ))}
            </div>
            <div className="relative min-h-[260px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={reduce ? undefined : { opacity: 0, y: -10, filter: "blur(6px)" }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Visual index={active} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
      <ol>
        {STEPS.map((s, i) => (
          <Step key={s.n} step={s} index={i} onActive={setActive} active={active === i} />
        ))}
      </ol>
    </div>
  );
}
