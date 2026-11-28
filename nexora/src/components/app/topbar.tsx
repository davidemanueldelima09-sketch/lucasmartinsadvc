"use client";

import Link from "next/link";
import { useState } from "react";
import * as D from "@radix-ui/react-dialog";
import { Bell, Check, ChevronsUpDown, LogOut, Menu, Plus, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "@/components/ui/dropdown";
import { ThemeToggle } from "./theme-toggle";
import { Sidebar } from "./sidebar";
import type { NavSection } from "@/lib/navigation";
import { markNotificationsRead, signOut, switchOrganization } from "@/lib/actions/session";
import { initials, relativeTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { ROLE_LABEL, type Role } from "@/lib/auth/permissions";

type Notification = { id: string; title: string; body: string; kind: string; href: string | null; created_at: string; read: boolean };

export function Topbar({
  sections, org, memberships, user, notifications, isSuperadmin, planName, trialDaysLeft, aiEnabled,
}: {
  sections: NavSection[];
  org: { id: string; name: string; slug: string };
  memberships: { id: string; name: string; slug: string; role: Role }[];
  user: { name: string; email: string; role: Role };
  notifications: Notification[];
  isSuperadmin: boolean;
  planName?: string;
  trialDaysLeft?: number | null;
  aiEnabled: boolean;
}) {
  const [mobile, setMobile] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md lg:px-6">
      <D.Root open={mobile} onOpenChange={setMobile}>
        <D.Trigger asChild>
          <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Abrir menu"><Menu /></Button>
        </D.Trigger>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
          <D.Content className="fixed inset-y-0 left-0 z-50 w-72 shadow-float data-[state=open]:animate-fade-in lg:hidden">
            <D.Title className="sr-only">Menu</D.Title>
            <D.Description className="sr-only">Navegação principal</D.Description>
            <Sidebar sections={sections} isSuperadmin={isSuperadmin} planName={planName} trialDaysLeft={trialDaysLeft} onNavigate={() => setMobile(false)} />
          </D.Content>
        </D.Portal>
      </D.Root>

      <Dropdown>
        <DropdownTrigger asChild>
          <button className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-surface-2" aria-label="Trocar empresa">
            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-foreground text-[10px] font-semibold text-background">{initials(org.name)}</span>
            <span className="truncate text-[13.5px] font-medium">{org.name}</span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-subtle" />
          </button>
        </DropdownTrigger>
        <DropdownContent align="start" className="w-64">
          <DropdownLabel>Empresas</DropdownLabel>
          {memberships.map((m) => (
            <form key={m.id} action={switchOrganization}>
              <input type="hidden" name="org" value={m.id} />
              <DropdownItem asChild>
                <button type="submit" className="w-full">
                  <span className="grid size-5 place-items-center rounded bg-surface-3 text-[9px] font-semibold">{initials(m.name)}</span>
                  <span className="flex-1 truncate text-left">{m.name}</span>
                  {m.id === org.id && <Check className="!text-primary" />}
                </button>
              </DropdownItem>
            </form>
          ))}
          <DropdownSeparator />
          <DropdownItem asChild><Link href="/onboarding?nova=1"><Plus /> Criar nova empresa</Link></DropdownItem>
        </DropdownContent>
      </Dropdown>

      <div className="ml-auto flex items-center gap-1">
        {aiEnabled && (
          <Button asChild variant="ghost" size="sm" className="hidden text-ai-ink hover:bg-ai-soft sm:inline-flex">
            <Link href="/app/ia"><Sparkles /> Perguntar à IA</Link>
          </Button>
        )}
        <ThemeToggle />

        <Dropdown onOpenChange={(o) => { if (!o && unread) void markNotificationsRead(); }}>
          <DropdownTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Notificações${unread ? ` (${unread} novas)` : ""}`} className="relative">
              <Bell />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />}
            </Button>
          </DropdownTrigger>
          <DropdownContent className="w-[340px] p-0">
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <span className="text-[13px] font-semibold">Notificações</span>
              {unread > 0 && <span className="text-[11.5px] text-muted">{unread} não lida{unread > 1 ? "s" : ""}</span>}
            </div>
            <div className="max-h-96 overflow-y-auto scrollbar-thin">
              {notifications.length === 0 ? (
                <p className="px-4 py-10 text-center text-[13px] text-muted">Tudo em dia por aqui.</p>
              ) : (
                notifications.map((n) => (
                  <DropdownItem key={n.id} asChild className="rounded-none border-b border-border px-3.5 py-3 last:border-0">
                    <Link href={n.href ?? "/app"} className="flex items-start gap-3">
                      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.kind === "warning" ? "bg-yellow" : n.kind === "danger" || n.kind === "billing" ? "bg-primary" : n.kind === "ai" ? "bg-ai" : n.kind === "success" ? "bg-success" : "bg-subtle", n.read && "opacity-30")} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium text-foreground">{n.title}</span>
                        {n.body && <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{n.body}</span>}
                        <span className="mt-1 block text-[11.5px] text-subtle">{relativeTime(n.created_at)}</span>
                      </span>
                    </Link>
                  </DropdownItem>
                ))
              )}
            </div>
          </DropdownContent>
        </Dropdown>

        <Dropdown>
          <DropdownTrigger asChild>
            <button className="ml-1 grid size-8 place-items-center rounded-full bg-primary text-[11px] font-semibold text-white ring-offset-2 ring-offset-background hover:ring-2 hover:ring-primary/30" aria-label="Menu do usuário">
              {initials(user.name || user.email)}
            </button>
          </DropdownTrigger>
          <DropdownContent className="w-60">
            <div className="px-2 py-2">
              <p className="truncate text-[13px] font-medium">{user.name || "Usuário"}</p>
              <p className="truncate text-[12px] text-muted">{user.email}</p>
              <p className="mt-1 text-[11.5px] text-subtle">{ROLE_LABEL[user.role]} · {org.name}</p>
            </div>
            <DropdownSeparator />
            <DropdownItem asChild><Link href="/app/configuracoes/perfil"><User /> Meu perfil</Link></DropdownItem>
            <DropdownSeparator />
            <form action={signOut}>
              <DropdownItem asChild><button type="submit" className="w-full"><LogOut /> Sair</button></DropdownItem>
            </form>
          </DropdownContent>
        </Dropdown>
      </div>
    </header>
  );
}
