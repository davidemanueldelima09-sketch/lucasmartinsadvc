"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

export function SettingsTabs({ items }: { items: { key: string; href: string; label: string }[] }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/app/configuracoes" ? pathname === href : pathname.startsWith(href));
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto border-b border-border scrollbar-thin" aria-label="Configurações">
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
