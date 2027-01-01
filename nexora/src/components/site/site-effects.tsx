"use client";

import { useEffect, useRef } from "react";
import {
  motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, wrap,
} from "motion/react";
import { cn } from "@/lib/utils/cn";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Barra de progresso de leitura no topo da página. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden style={{ scaleX }} className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-[linear-gradient(90deg,#4aa8e0,#ff168d)]" />;
}

/**
 * Efeitos globais leves:
 *  - "spotlight": elementos com a classe .spotlight recebem --mx/--my (brilho que segue o mouse);
 *  - entrada suave dos elementos com [data-pop] ao aparecerem na tela.
 */
export function SiteFx() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.(".spotlight") as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}

/**
 * Revela o conteúdo com máscara (de baixo para cima) e leve desfoque.
 * A visibilidade é observada num wrapper SEM clip-path: no Chromium um elemento todo
 * recortado (inset 100%) nunca conta como visível para o IntersectionObserver, e o
 * título ficava oculto para sempre.
 */
export function MaskReveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -60px 0px" });
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className={className} data-mask-reveal={inView || reduce ? "shown" : "hidden"}>
      <motion.div
        initial={reduce ? false : { clipPath: "inset(0 0 100% 0)", y: 30, opacity: 0.2, filter: "blur(8px)" }}
        animate={inView || reduce ? { clipPath: "inset(0 0 -20% 0)", y: 0, opacity: 1, filter: "blur(0px)" } : undefined}
        transition={{ duration: 1, ease: EASE, delay }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Texto com letras que sobem uma a uma. */
export function LetterReveal({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  return (
    <p ref={ref} className={cn("flex justify-center overflow-hidden", className)} aria-label={text}>
      {text.split("").map((ch, i) => (
        <motion.span key={i} aria-hidden className="inline-block"
          initial={reduce ? false : { y: "105%", rotate: 8 }}
          animate={inView || reduce ? { y: "0%", rotate: 0 } : undefined}
          transition={{ duration: 0.9, ease: EASE, delay: i * 0.06 }}>
          {ch}
        </motion.span>
      ))}
    </p>
  );
}

/** Bolha de cor que flutua com parallax na rolagem. */
export function ParallaxBlob({ className, speed = 0.25, color = "#ff168d" }: { className?: string; speed?: number; color?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 300}px`, `${-speed * 300}px`]);
  const rotate = useTransform(scrollYProgress, [0, 1], [0, 90 * speed]);
  return (
    <motion.div ref={ref} aria-hidden style={reduce ? undefined : { y, rotate }}
      className={cn("pointer-events-none absolute rounded-full opacity-25 blur-[90px]", className)}>
      <div className="size-full rounded-full" style={{ background: `radial-gradient(circle, ${color}, transparent 70%)` }} />
    </motion.div>
  );
}

/** Faixa contínua que acelera e inclina conforme a velocidade da rolagem. */
export function VelocityMarquee({ items, baseVelocity = -2.2, className }: { items: string[]; baseVelocity?: number; className?: string }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [-1500, 0, 1500], [-4, 0, 4], { clamp: false });
  const skew = useTransform(velocity, [-2000, 0, 2000], [8, 0, -8]);
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const dir = useRef(1);
  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = dir.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1; else if (f > 0) dir.current = 1;
    move += dir.current * move * f;
    baseX.set(baseX.get() + move);
  });
  const list = [...items, ...items, ...items, ...items];
  return (
    <div className={cn("overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]", className)}>
      <motion.div className="flex w-max gap-4 whitespace-nowrap" style={{ x, skewX: reduce ? 0 : skew }}>
        {list.map((t, i) => (
          <span key={i} aria-hidden={i >= items.length} className="flex items-center gap-4 text-[15px] text-navy/65">
            <span className="size-1.5 rounded-full bg-[#ff168d]/80" />{t}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
