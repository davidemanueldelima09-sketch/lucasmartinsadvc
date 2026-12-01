"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, BarChart3, Bot, Building2, CreditCard, FileClock, Handshake, Inbox, Layers, Package, Search, Sparkles, Ticket, Users, Webhook } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils/cn";

const ITEMS = [
  { href: "/admin", label: "Visão geral", icon: BarChart3 },
  { href: "/admin/agentes", label: "Sede dos agentes", icon: Bot },
  { href: "/admin/empresas", label: "Empresas", icon: Building2 },
  { href: "/admin/usuarios", label: "Usuários", icon: Users },
  { href: "/admin/assinaturas", label: "Assinaturas e pagamentos", icon: CreditCard },
  { href: "/admin/planos", label: "Planos", icon: Package },
  { href: "/admin/cupons", label: "Cupons", icon: Ticket },
  { href: "/admin/parceiros", label: "Parceiros e indicações", icon: Handshake },
  { href: "/admin/prospeccao", label: "Prospecção", icon: Search },
  { href: "/admin/segmentos", label: "Segmentos e módulos", icon: Layers },
  { href: "/admin/contatos", label: "Contatos", icon: Inbox },
  { href: "/admin/webhooks", label: "Webhooks Asaas", icon: Webhook },
  { href: "/admin/auditoria", label: "Auditoria", icon: FileClock },
];

export function AdminNav() {
  const pathname = usePathname();
  const active = (h: string) => (h === "/admin" ? pathname === h : pathname.startsWith(h));
  return (
    <div className="flex h-full flex-col bg-navy text-[#cfe3f2]">
      <div className="flex h-14 items-center gap-2 px-4">
        <Logo inverted />
        <span className="rounded bg-[#ffe500] px-1.5 py-px text-[10px] font-bold tracking-wide text-[#0b0b0d]">ADMIN</span>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-2" aria-label="Superadmin">
        {ITEMS.map(({ href, label, icon: I }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
            className={cn("flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] hover:bg-white/[0.06] hover:text-white", active(href) && "bg-white/[0.08] text-white")}>
            <I className={cn("size-[17px]", active(href) && "text-[#ffe500]")} />{label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-white/[0.08] p-2.5">
        <Link href="/app" className="flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] hover:bg-white/[0.06] hover:text-white">
          <ArrowLeft className="size-[17px]" /> Voltar ao app
        </Link>
      </div>
    </div>
  );
}

export function AdminMobileNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-border px-4 py-2 lg:hidden" aria-label="Superadmin">
      {ITEMS.map(({ href, label }) => (
        <Link key={href} href={href} className={cn("whitespace-nowrap rounded-md px-2.5 py-1 text-[12.5px] text-muted", (href === "/admin" ? pathname === href : pathname.startsWith(href)) && "bg-surface-2 text-foreground")}>{label}</Link>
      ))}
    </nav>
  );
}
