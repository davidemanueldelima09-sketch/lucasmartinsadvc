import { Suspense } from "react";
import { requireSuperadmin } from "@/lib/auth/superadmin";
import { Flash } from "@/components/app/flash";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { AdminMobileNav, AdminNav } from "./admin-nav";

export const metadata = { title: { default: "Superadmin", template: "%s · Superadmin NEXORA" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireSuperadmin();
  return (
    <div className="min-h-dvh lg:pl-[248px]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block"><AdminNav /></aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md lg:px-8">
        <span className="text-[13px] text-muted">Área restrita · ações auditadas</span>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[13px] sm:inline">{admin.name || admin.email}</span>
          <ThemeToggle />
        </div>
      </header>
      <AdminMobileNav />
      <main className="mx-auto w-full max-w-[1400px] px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      <Suspense><Flash /></Suspense>
    </div>
  );
}
