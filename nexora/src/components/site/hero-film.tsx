"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, Play } from "lucide-react";
import { ProductFilm } from "./product-film";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Abertura cinematográfica: título sobre o "filme" do produto inclinado em perspectiva.
 * Ao rolar, o título se afasta e o painel endireita e cresce até ocupar a tela (zoom).
 */
export function HeroFilm({ trialDays }: { trialDays: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });

  const titleOpacity = useTransform(p, [0, 0.28], [1, 0]);
  const titleY = useTransform(p, [0, 0.35], [0, -90]);
  const titleScale = useTransform(p, [0, 0.35], [1, 0.92]);
  const filmScale = useTransform(p, [0, 0.62], [0.74, 1]);
  const titleRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const [startY, setStartY] = useState(320);
  // O painel começa logo abaixo dos botões (medido), qualquer que seja a tela.
  useLayoutEffect(() => {
    const measure = () => {
      const t = titleRef.current, f = filmRef.current;
      if (!t || !f) return;
      const centeredTop = (window.innerHeight - f.offsetHeight) / 2;
      setStartY(Math.max(0, t.offsetTop + t.offsetHeight + 36 - centeredTop));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (titleRef.current) ro.observe(titleRef.current);
    if (filmRef.current) ro.observe(filmRef.current);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  const filmY = useTransform(p, [0, 0.62], [startY, 0]);
  const filmRotate = useTransform(p, [0, 0.55], [24, 0]);
  const glow = useTransform(p, [0, 0.6], [0.55, 0.15]);
  const captionOpacity = useTransform(p, [0.62, 0.75, 0.95, 1], [0, 1, 1, 0.6]);

  return (
    <section ref={ref} className="site-sky relative h-[240vh] max-md:h-[150vh]">
      <div className="sticky top-0 flex h-dvh flex-col items-center overflow-hidden">
        {/* atmosfera */}
        <div className="site-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_55%_at_50%_30%,black,transparent)]" aria-hidden />
        <motion.div style={{ opacity: glow }} className="pointer-events-none absolute left-1/2 top-[38%] h-[60vh] w-[90vw] max-w-[1100px] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,22,141,0.35),rgba(74,168,224,0.25)_55%,transparent)] blur-2xl" aria-hidden />
        <div className="site-noise pointer-events-none absolute inset-0" aria-hidden />

        {/* título */}
        <motion.div ref={titleRef} style={reduce ? undefined : { opacity: titleOpacity, y: titleY, scale: titleScale }} className="relative z-10 mx-auto flex max-w-[980px] flex-col items-center px-4 pt-[9vh] text-center sm:pt-[11vh]">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}
            className="inline-flex items-center gap-2 rounded-full bg-white/80 py-1 pl-1 pr-3.5 text-[12.5px] text-navy/75 shadow-[0_8px_30px_-12px_rgba(28,110,164,0.5)] backdrop-blur">
            <span className="grid size-6 place-items-center rounded-full bg-[#ff168d] text-white"><Play className="size-3 fill-current" /></span>
            Veja o NEXORA funcionando
          </motion.p>
          <h1 className="font-display mt-6 text-balance text-[44px] font-semibold leading-[0.92] tracking-[-0.055em] text-navy sm:text-[84px] lg:text-[104px]">
            <motion.span className="block" initial={{ opacity: 0, y: 40, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, ease: EASE, delay: 0.1 }}>
              Sua empresa
            </motion.span>
            <motion.span className="block" initial={{ opacity: 0, y: 40, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, ease: EASE, delay: 0.22 }}>
              <span className="font-serif-accent pr-2 text-[1.06em] text-[#ff168d]">em movimento.</span>
            </motion.span>
          </h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.4 }}
            className="mt-6 max-w-[36rem] text-pretty text-[16.5px] leading-relaxed text-navy/70 sm:text-[19px]">
            Venda, estoque e caixa se atualizam sozinhos a cada pedido. Um painel só, do primeiro cliente ao relatório do mês.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.52 }} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/cadastro" className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#ff168d] px-7 text-[15px] font-medium text-white shadow-[0_14px_40px_-12px_rgba(255,22,141,0.8)] transition-colors hover:bg-[#e60f7d]">
              Começar grátis por {trialDays} dias <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/planos" className="inline-flex h-12 items-center justify-center rounded-full border border-navy/15 bg-white/70 px-6 text-[15px] text-navy/85 backdrop-blur transition-colors hover:bg-white">
              Ver planos
            </Link>
          </motion.div>
        </motion.div>

        {/* filme do produto */}
        <div className="absolute inset-x-0 top-0 flex h-full items-center justify-center [perspective:1600px]">
          <motion.div
            ref={filmRef}
            style={reduce ? { y: startY, scale: 0.8 } : { y: filmY, scale: filmScale, rotateX: filmRotate }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.6 }}
            className="w-[min(1180px,94vw)] origin-top will-change-transform max-md:w-[170vw]"
          >
            <div className="relative rounded-[22px] bg-white/60 p-[6px] shadow-[0_60px_140px_-40px_rgba(15,41,66,0.55),0_0_0_1px_rgba(255,255,255,0.9)] backdrop-blur sm:p-2">
              <ProductFilm />
              <div className="pointer-events-none absolute inset-0 rounded-[22px] bg-[linear-gradient(160deg,rgba(255,255,255,0.35),transparent_35%)]" aria-hidden />
            </div>
          </motion.div>
        </div>

        <motion.p style={reduce ? { opacity: 0 } : { opacity: captionOpacity }} className="absolute bottom-5 left-1/2 -translate-x-1/2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-navy/55">
          Demonstração ilustrativa do painel
        </motion.p>
      </div>
    </section>
  );
}

/** Seção que "chega" com zoom: começa menor e arredondada e cresce até ocupar a largura. */
export function ZoomSection({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.25"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [56, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [0.35, 1]);
  return (
    <motion.div ref={ref} style={reduce ? undefined : { scale, borderRadius: radius, opacity }} className={`origin-top overflow-clip ${className ?? ""}`}>
      {children}
    </motion.div>
  );
}
