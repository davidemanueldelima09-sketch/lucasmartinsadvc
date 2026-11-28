import Link from "next/link";
import { cn } from "@/lib/utils/cn";

/** Abas baseadas em rota (server component). */
export function RouteTabs({ items, active }: { items: { href: string; label: string; key: string }[]; active: string }) {
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto border-b border-border scrollbar-thin" aria-label="Seções">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={cn(
            "relative whitespace-nowrap px-3 pb-2.5 pt-1 text-[13px] font-medium text-muted transition-colors hover:text-foreground",
            active === t.key && "text-foreground after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary",
          )}
          aria-current={active === t.key ? "page" : undefined}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
