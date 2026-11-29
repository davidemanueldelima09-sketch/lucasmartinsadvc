"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Settings, Shield } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Icon } from "./icon";
import type { NavSection } from "@/lib/navigation";
import { cn } from "@/lib/utils/cn";
import { motion } from "motion/react";

export function Sidebar({
  sections, isSuperadmin, planName, trialDaysLeft, onNavigate,
}: {
  sections: NavSection[];
  isSuperadmin: boolean;
  planName?: string;
  trialDaysLeft?: number | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`));
  const groupActive = (href: string, children?: { href: string }[]) =>
    isActive(href) || (children ?? []).some((c) => isActive(c.href)) || pathname.startsWith(href.split("/").slice(0, 3).join("/") + "/");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <div className="flex h-full flex-col border-r border-border bg-sidebar text-sidebar-fg/75">
      <div className="flex h-14 items-center px-4">
        <Link href="/app" onClick={onNavigate}><Logo /></Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 scrollbar-thin" aria-label="Principal">
        {sections.map((s) => (
          <div key={s.label} className="mt-4 first:mt-1">
            <p className="px-2.5 pb-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-sidebar-fg/45">{s.label}</p>
            <ul className="space-y-0.5">
              {s.items.map((item) => {
                const expanded = open[item.href] ?? groupActive(item.href, item.children);
                const active = item.children ? groupActive(item.href, item.children) : isActive(item.href);
                return (
                  <li key={item.href}>
                    <div className="flex items-center">
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                          "group relative flex flex-1 items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] transition-colors hover:bg-white/60 hover:text-sidebar-fg dark:hover:bg-white/[0.06]",
                          active && "font-medium text-sidebar-fg hover:bg-transparent",
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-md bg-white shadow-card dark:bg-white/[0.08]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                        <span className={cn("relative grid size-5 place-items-center transition-transform duration-300 group-hover:scale-110", active && "text-[#ff168d]")}>
                          <Icon name={item.icon} className="size-[17px]" />
                        </span>
                        <span className="relative truncate">{item.label}</span>
                      </Link>
                      {item.children && (
                        <button
                          type="button"
                          onClick={() => setOpen((o) => ({ ...o, [item.href]: !expanded }))}
                          className="ml-0.5 rounded p-1.5 text-sidebar-fg/45 hover:bg-white/60 hover:text-sidebar-fg dark:hover:bg-white/[0.06]"
                          aria-label={expanded ? `Recolher ${item.label}` : `Expandir ${item.label}`}
                          aria-expanded={expanded}
                        >
                          <ChevronDown className={cn("size-3.5 transition-transform", !expanded && "-rotate-90")} />
                        </button>
                      )}
                    </div>
                    {item.children && expanded && (
                      <ul className="rows-enter ml-[21px] mt-0.5 space-y-0.5 border-l border-sidebar-fg/10 pl-2.5">
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link
                              href={c.href}
                              onClick={onNavigate}
                              className={cn(
                                "block rounded-md px-2.5 py-[5px] text-[13px] text-sidebar-fg/60 hover:bg-white/60 hover:text-sidebar-fg dark:hover:bg-white/[0.06]",
                                isActive(c.href) && "font-medium text-[#ff168d]",
                              )}
                            >
                              {c.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-sidebar-fg/10 p-2.5">
        {isSuperadmin && (
          <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] hover:bg-white/60 hover:text-sidebar-fg dark:hover:bg-white/[0.06]">
            <Shield className="size-[17px] text-[#ff168d]" /> Superadmin
          </Link>
        )}
        <Link
          href="/app/configuracoes"
          onClick={onNavigate}
          className={cn("flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] hover:bg-white/60 hover:text-sidebar-fg dark:hover:bg-white/[0.06]", pathname.startsWith("/app/configuracoes") && "bg-white font-medium text-sidebar-fg shadow-card dark:bg-white/[0.08]")}
        >
          <Settings className="size-[17px]" /> Configurações
        </Link>
        {planName && (
          <Link href="/app/configuracoes/assinatura" onClick={onNavigate} className="mt-2 block rounded-lg border border-sidebar-fg/10 bg-white/70 p-3 hover:border-sidebar-fg/20 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-sidebar-fg/60">Plano</span>
              <span className="text-[12px] font-semibold text-sidebar-fg">{planName}</span>
            </div>
            {trialDaysLeft !== null && trialDaysLeft !== undefined && (
              <>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-sidebar-fg/10">
                  <div className="bar-grow h-full rounded-full bg-[#ff168d]" style={{ width: `${Math.max(4, Math.min(100, (trialDaysLeft / 14) * 100))}%` }} />
                </div>
                <p className="mt-1.5 text-[11.5px] text-sidebar-fg/60">
                  {trialDaysLeft > 0 ? `${trialDaysLeft} dia${trialDaysLeft === 1 ? "" : "s"} de avaliação` : "Avaliação encerrada"}
                </p>
              </>
            )}
          </Link>
        )}
      </div>
    </div>
  );
}
