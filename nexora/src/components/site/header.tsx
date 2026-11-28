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

/** Cabeçalho escuro (as páginas do site abrem com uma faixa escura); vira vidro ao rolar. */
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
        "dark sticky top-0 z-40 text-white transition-[background,border-color,backdrop-filter] duration-300",
        scrolled || open ? "border-b border-white/[0.08] bg-[#0b0b0d]/75 backdrop-blur-xl" : "border-b border-transparent bg-[#0b0b0d]",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-8 px-4 sm:px-6">
        <Link href="/" aria-label="NEXORA — início" onClick={() => setOpen(false)}><Logo inverted /></Link>
        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Site">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-[13.5px] text-white/60 transition-colors hover:text-white",
                  active && "text-white",
                )}
              >
                {active && <span className="absolute inset-0 -z-10 rounded-full bg-white/[0.07] ring-1 ring-inset ring-white/10" />}
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/login" className="hidden rounded-full px-3.5 py-1.5 text-[13.5px] text-white/70 transition-colors hover:text-white sm:inline-flex">Entrar</Link>
          <Link
            href="/cadastro"
            className="group hidden items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[13.5px] font-medium text-[#0b0b0d] transition-colors hover:bg-white/90 sm:inline-flex"
          >
            Começar grátis
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full text-white/80 hover:bg-white/10 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-white/[0.08] px-4 pb-6 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Site (móvel)">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="font-display border-b border-white/[0.08] py-3.5 text-[20px] tracking-[-0.02em] text-white/90">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Link href="/login" onClick={() => setOpen(false)} className="rounded-full border border-white/15 py-2.5 text-center text-[14px]">Entrar</Link>
            <Link href="/cadastro" onClick={() => setOpen(false)} className="rounded-full bg-[#ff168d] py-2.5 text-center text-[14px] font-medium">Começar grátis</Link>
          </div>
        </div>
      )}
    </header>
  );
}
