"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils/cn";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false, loading: () => null });

function subscribeMedia(query: string) {
  return (cb: () => void) => {
    const m = window.matchMedia(query);
    m.addEventListener("change", cb);
    return () => m.removeEventListener("change", cb);
  };
}
const reducedSub = subscribeMedia("(prefers-reduced-motion: reduce)");
const compactSub = subscribeMedia("(max-width: 767px)");
const noop = () => () => {};

let webglCache: boolean | null = null;
function hasWebGL() {
  if (webglCache !== null) return webglCache;
  try {
    const c = document.createElement("canvas");
    webglCache = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

/** Estado estático elegante: usado ao carregar, sem WebGL ou com reduced motion. */
export function HeroFallback({ className }: { className?: string }) {
  return (
    <div className={cn("relative grid h-full w-full place-items-center", className)} aria-hidden>
      <div className="absolute size-[62%] rounded-full bg-[#ff168d] opacity-[0.1] blur-[90px]" />
      <svg viewBox="0 0 240 260" className="relative w-[58%] max-w-[340px] drop-shadow-[0_40px_60px_rgba(28,110,164,0.35)]">
        <defs>
          <linearGradient id="nx-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.45" stopColor="#f3faff" />
            <stop offset="1" stopColor="#a8daf7" />
          </linearGradient>
          <linearGradient id="nx-rim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ff168d" stopOpacity="0.9" />
            <stop offset="0.4" stopColor="#ff168d" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="nx-dot" cx="0.35" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#ff7cc0" />
            <stop offset="1" stopColor="#ff168d" />
          </radialGradient>
        </defs>
        <g strokeLinejoin="round">
          <path d="M40 230V70l160 160V70" fill="none" stroke="url(#nx-metal)" strokeWidth="46" strokeLinecap="round" />
          <path d="M40 230V70l160 160V70" fill="none" stroke="url(#nx-rim)" strokeWidth="46" strokeLinecap="round" opacity="0.55" />
          <path d="M40 230V70l160 160V70" fill="none" stroke="#1c6ea4" strokeOpacity="0.15" strokeWidth="1.5" />
        </g>
        <circle cx="200" cy="26" r="20" fill="url(#nx-dot)" />
      </svg>
    </div>
  );
}

/**
 * Cena 3D do hero: carregada sob demanda (bundle separado), pausada fora da tela,
 * com fallback estático. O título (LCP) é renderizado no servidor, fora do canvas.
 */
export function Hero3D({ className }: { className?: string }) {
  const reduced = useSyncExternalStore(reducedSub, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => true);
  const compact = useSyncExternalStore(compactSub, () => window.matchMedia("(max-width: 767px)").matches, () => false);
  const webgl = useSyncExternalStore(noop, hasWebGL, () => false);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const use3D = webgl && !reduced;

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <HeroFallback className={cn("absolute inset-0 transition-opacity duration-700", use3D && ready ? "opacity-0" : "opacity-100")} />
      {use3D && (
        <div className={cn("absolute inset-0 transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}>
          <HeroScene active={visible} compact={compact} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
