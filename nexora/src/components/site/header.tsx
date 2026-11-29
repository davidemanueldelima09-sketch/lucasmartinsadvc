"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/funcionalidades", label: "Funcionalidades" },
  { href: "/segmentos", label: "Segmentos" },
  { href: "/planos", label: "Planos" },
  { href: "/sobre", label: "Sobre" },
  { href: "/contato", label: "Contato" },
];

/** Cabeçalho azul bebê (as páginas do site abrem com uma faixa azul); vira vidro ao rolar. */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 text-navy transition-[background,border-color,backdrop-filter] duration-300",
        scrolled || open ? "border-b border-navy/12 bg-[#cbe8fb]/80 backdrop-blur-xl" : "border-b border-transparent bg-[#cbe8fb]",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-8 px-4 sm:px-6">
        <Link href="/" aria-label="NEXORA — início" onClick={() => setOpen(false)}><Logo /></Link>
        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Site">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-[13.5px] text-navy/70 transition-colors hover:text-navy",
                  active && "text-navy",
                )}
              >
                {active && <span className="absolute inset-0 -z-10 rounded-full bg-white/75 ring-1 ring-inset ring-navy/12" />}
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/login" className="hidden rounded-full px-3.5 py-1.5 text-[13.5px] text-navy/78 transition-colors hover:text-navy sm:inline-flex">Entrar</Link>
          <Link
            href="/cadastro"
            className="group hidden items-center gap-1.5 rounded-full bg-[#ff168d] px-4 py-1.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#e60f7d] sm:inline-flex"
          >
            Começar grátis
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full text-navy/85 hover:bg-white/60 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-navy/12 px-4 pb-6 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Site (móvel)">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="font-display border-b border-navy/12 py-3.5 text-[20px] tracking-[-0.02em] text-navy/92">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Link href="/login" onClick={() => setOpen(false)} className="rounded-full border border-navy/20 py-2.5 text-center text-[14px]">Entrar</Link>
            <Link href="/cadastro" onClick={() => setOpen(false)} className="rounded-full bg-[#ff168d] py-2.5 text-center text-[14px] font-medium text-white">Começar grátis</Link>
          </div>
        </div>
      )}
    </header>
  );
}
