"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils/cn";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Revela o conteúdo ao entrar na tela (fade + deslocamento). Respeita reduced motion. */
export function Reveal({ children, delay = 0, y = 28, className }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Lista com entrada escalonada. */
export function Stagger({ children, className, gap = 0.07 }: { children: React.ReactNode[]; className?: string; gap?: number }) {
  const reduce = useReducedMotion();
  return (
    <div className={className}>
      {children.map((c, i) => (
        <motion.div
          key={i}
          initial={reduce ? false : { opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.7, ease: EASE, delay: i * gap }}
          className="h-full"
        >
          {c}
        </motion.div>
      ))}
    </div>
  );
}

/** Item de grade com entrada escalonada (mantém as classes de grid no próprio item). */
export function StaggerItem({ children, index = 0, className, gap = 0.06 }: { children: React.ReactNode; index?: number; className?: string; gap?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.7, ease: EASE, delay: index * gap }}
    >
      {children}
    </motion.div>
  );
}

/** Inclinação 3D que segue o ponteiro (desativada em toque e reduced motion). */
export function Tilt({ children, className, max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 140, damping: 18, mass: 0.4 });
  const sy = useSpring(py, { stiffness: 140, damping: 18, mass: 0.4 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-max, max]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [max, -max]);
  const glareX = useTransform(sx, [-0.5, 0.5], ["10%", "90%"]);
  const glare = useTransform(glareX, (x) => `radial-gradient(600px circle at ${x} 0%, rgb(255 255 255 / 0.12), transparent 45%)`);

  return (
    <div style={{ perspective: 1600 }} className={className}>
      <motion.div
        ref={ref}
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse" || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          px.set((e.clientX - r.left) / r.width - 0.5);
          py.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => { px.set(0); py.set(0); }}
        className="relative will-change-transform"
      >
        {children}
        {!reduce && <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: glare }} />}
      </motion.div>
    </div>
  );
}

/** Botão/elemento magnético: aproxima-se levemente do cursor. */
export function Magnetic({ children, strength = 0.28, className }: { children: React.ReactNode; strength?: number; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.3 });
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.3 });
  return (
    <motion.div
      ref={ref}
      className={cn("inline-flex", className)}
      style={reduce ? undefined : { x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </motion.div>
  );
}

/** Contador animado — use apenas para valores reais (vindos do banco ou fatos do produto). */
export function Counter({ value, className, suffix = "" }: { value: number; className?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, value, { duration: 1.4, ease: EASE, onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduce, value]);
  return <span ref={ref} className={cn("tabular", className)}>{reduce ? value : shown}{suffix}</span>;
}

/** Faixa contínua (marquee). Pausa no hover; estática com reduced motion. */
export function Marquee({ items, className }: { items: string[]; className?: string }) {
  const list = [...items, ...items];
  return (
    <div className={cn("relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]", className)}>
      <div className="marquee-track flex w-max animate-marquee gap-3">
        {list.map((t, i) => (
          <span key={i} aria-hidden={i >= items.length} className="flex items-center gap-3 whitespace-nowrap text-[15px] text-white/55">
            <span className="size-1 rounded-full bg-[#ff168d]/80" />
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
