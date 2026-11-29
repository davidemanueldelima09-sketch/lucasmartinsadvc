"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";

/**
 * Anima o número dentro de um texto já formatado ("R$ 184.320,00", "88%", "1.240 un.").
 * Mantém prefixo, sufixo e casas decimais; textos sem número são exibidos como estão.
 */
export function AnimatedValue({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    const m = value.match(/-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:,\d+)?/);
    if (!el || !m || reduce) return;
    const raw = m[0];
    const decimals = raw.includes(",") ? raw.split(",")[1].length : 0;
    const target = Number(raw.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(target) || target === 0) return;
    const [before, after] = [value.slice(0, m.index), value.slice((m.index ?? 0) + raw.length)];
    const fmt = (v: number) => before + v.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + after;
    el.textContent = fmt(0);
    const c = animate(0, target, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (el.textContent = fmt(v)), onComplete: () => (el.textContent = value) });
    return () => c.stop();
  }, [value, reduce]);
  return <span ref={ref}>{value}</span>;
}
