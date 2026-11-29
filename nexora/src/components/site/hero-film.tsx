"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { ProductReel } from "./product-reel";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Abertura em vídeo: o filme do produto (~1 min, 13 cenas) já começa tocando em tela cheia.
 * Ao rolar: o painel dá zoom (aproxima), gira em perspectiva ("rolling") enquanto a frase entra,
 * e depois se afasta para o fundo, abrindo espaço para as seções.
 */
export function HeroFilm({ trialDays }: { trialDays: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.4 });

  // vídeo: zoom-in → rolagem 3D → afastar
  const vScale = useTransform(p, [0, 0.2, 0.48, 0.8], [1, 1.16, 0.6, 0.38]);
  const vRotY = useTransform(p, [0.2, 0.48, 0.8], [0, 18, 6]);
  const vRotX = useTransform(p, [0.2, 0.48, 0.8], [0, 6, 28]);
  const vX = useTransform(p, [0.2, 0.48, 0.8], ["0vw", "-24vw", "0vw"]);
  const vY = useTransform(p, [0.5, 0.82], ["0vh", "-38vh"]);
  const vOpacity = useTransform(p, [0.75, 0.9], [1, 0]);
  const vRadius = useTransform(p, [0, 0.12], [0, 28]);
  // cartão de abertura (sobre o vídeo)
  const introOpacity = useTransform(p, [0, 0.12], [1, 0]);
  const introY = useTransform(p, [0, 0.12], [0, 40]);
  // frase que entra durante a rolagem
  const lineOpacity = useTransform(p, [0.38, 0.48, 0.64, 0.72], [0, 1, 1, 0]);
  const lineX = useTransform(p, [0.38, 0.5], ["10vw", "0vw"]);
  const bigScale = useTransform(p, [0.72, 1], [0.8, 1.3]);
  const bigOpacity = useTransform(p, [0.72, 0.82, 1], [0, 1, 1]);

  return (
    <section ref={ref} className="site-sky relative -mt-16 h-[320vh] max-md:h-[240vh]">
      <div className="sticky top-0 h-dvh overflow-hidden">
        <div className="site-dots pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="site-noise pointer-events-none absolute inset-0" aria-hidden />

        {/* vídeo do produto */}
        <div className="absolute inset-0 flex items-center justify-center pt-16 [perspective:1800px] max-md:items-start max-md:pt-24">
          <motion.div
            style={reduce ? undefined : { scale: vScale, rotateY: vRotY, rotateX: vRotX, x: vX, y: vY, opacity: vOpacity, borderRadius: vRadius }}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease: EASE }}
            className="w-[min(100vw,calc((100dvh-88px)*1.6))] overflow-hidden shadow-[0_60px_140px_-40px_rgba(15,41,66,0.55)] will-change-transform max-md:w-[135vw]"
          >
            <ProductReel />
          </motion.div>
        </div>

        {/* cartão de abertura */}
        <motion.div style={reduce ? undefined : { opacity: introOpacity, y: introY }}
          className="absolute bottom-5 left-4 right-4 z-20 max-w-[460px] rounded-3xl bg-white/85 p-5 shadow-[0_30px_80px_-30px_rgba(15,41,66,0.55)] backdrop-blur-xl sm:bottom-8 sm:left-8 sm:right-auto sm:p-7">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7, ease: EASE }} className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-navy/60">
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#ff168d] opacity-70" /><span className="relative size-2 rounded-full bg-[#ff168d]" /></span>
            Reproduzindo · tour pelo NEXORA
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8, ease: EASE }} className="font-display mt-3 text-[30px] font-bold leading-[1] tracking-[-0.04em] text-navy sm:text-[40px]">
            Sua empresa <span className="font-serif-accent text-[#ff168d]">em movimento.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.8 }} className="mt-3 text-[14.5px] leading-relaxed text-navy/70 max-sm:hidden">
            CRM, vendas, financeiro, estoque, compras, produção e serviços — tudo conectado, do pedido ao caixa.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.7, ease: EASE }} className="mt-5 flex gap-2">
            <Link href="/cadastro" className="btn-shine group inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#ff168d] px-5 text-[14.5px] font-medium text-white shadow-[0_14px_40px_-12px_rgba(255,22,141,0.8)] transition-colors hover:bg-[#e60f7d] sm:flex-none">
              Testar {trialDays} dias grátis <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/planos" className="inline-flex h-11 items-center justify-center rounded-full border border-navy/15 bg-white px-5 text-[14.5px] text-navy/85 hover:bg-[#f3faff]">Planos</Link>
          </motion.div>
          <p className="mt-3 text-[11px] text-navy/45">Demonstração com dados ilustrativos</p>
        </motion.div>

        {/* frase durante a rolagem */}
        <motion.div style={reduce ? { opacity: 0 } : { opacity: lineOpacity, x: lineX }} className="pointer-events-none absolute right-[5vw] top-1/2 z-10 hidden max-w-[34vw] -translate-y-1/2 md:block">
          <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-[#c20068]">Do pedido ao caixa</p>
          <p className="font-display mt-4 text-[clamp(36px,4.6vw,72px)] font-bold leading-[0.98] tracking-[-0.045em] text-navy">
            Cada clique atualiza <span className="font-serif-accent text-[#ff168d]">a empresa inteira.</span>
          </p>
        </motion.div>

        {/* palavra final que cresce (zoom) */}
        <motion.p style={reduce ? { opacity: 0 } : { opacity: bigOpacity, scale: bigScale }} className="font-display pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 text-center text-[clamp(48px,11vw,180px)] font-bold leading-none tracking-[-0.06em] text-navy">
          Tudo <span className="font-serif-accent text-[#ff168d]">conectado.</span>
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
