"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

export function SettingsTabs({ items }: { items: { key: string; href: string; label: string }[] }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const active = (href: string) => (href === "/app/configuracoes" ? pathname === href : pathname.startsWith(href));

  // No celular a barra rola na horizontal: centraliza a aba ativa (só na horizontal, sem mexer na rolagem da página).
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav.current || !el) return;
    const n = nav.current;
    n.scrollLeft = Math.max(0, el.offsetLeft - n.offsetLeft - (n.clientWidth - el.offsetWidth) / 2);
  }, [pathname]);

  return (
    <nav ref={nav} className="-mb-px flex gap-1 overflow-x-auto border-b border-border scrollbar-thin" aria-label="Configurações">
      {items.map((t) => (
        <Link key={t.key} href={t.href} aria-current={active(t.href) ? "page" : undefined}
          className={cn("relative whitespace-nowrap px-3 pb-2.5 pt-1 text-[13px] font-medium text-muted hover:text-foreground",
            active(t.href) && "text-foreground after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
