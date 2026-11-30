import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { requireOrg, subscriptionAllowsAccess } from "@/lib/auth/context";
import { visibleNavigation } from "@/lib/navigation";
import { vocabFor } from "@/lib/niches";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";
import { Flash } from "@/components/app/flash";
import { BillingBanner } from "@/components/app/billing-banner";
import { daysUntil } from "@/lib/utils/format";

const OPEN_WHEN_BLOCKED = ["/app/bloqueado", "/app/configuracoes/assinatura", "/app/configuracoes/perfil", "/app/configuracoes/privacidade"];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireOrg();
  const path = (await headers()).get("x-nexora-path") ?? "";
  const open = OPEN_WHEN_BLOCKED.some((p) => path === p || path.startsWith(`${p}/`));
  const access = subscriptionAllowsAccess(ctx.subscription);
  // Sem teste válido nem pagamento: painel bloqueado (só cobrança, perfil, privacidade/exportação)
  if (!access && !open) redirect(ctx.org.onboarding_completed_at ? "/app/bloqueado" : "/onboarding/pagamento");
  if (!ctx.org.onboarding_completed_at && !open) redirect("/onboarding/modulos");

  const supabase = await createClient();
  const [{ data: notes }, { data: reads }] = await Promise.all([
    supabase.from("notifications").select("id, title, body, kind, href, created_at").eq("organization_id", ctx.org.id).order("created_at", { ascending: false }).limit(15),
    supabase.from("notification_reads").select("notification_id").eq("user_id", ctx.user.id).limit(500),
  ]);
  const readSet = new Set((reads ?? []).map((r) => r.notification_id));
  const notifications = (notes ?? []).map((n) => ({ ...n, read: readSet.has(n.id) }));

  const sections = visibleNavigation(ctx.modules, ctx.permissions, vocabFor(ctx.org.niche).customers);
  const sub = ctx.subscription;
  const trialDaysLeft = sub?.status === "trialing" && sub.trial_ends_at
    ? daysUntil(sub.trial_ends_at)
    : null;

  return (
    <div className="min-h-dvh bg-background lg:pl-[248px]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block">
        <Sidebar sections={sections} isSuperadmin={ctx.profile.is_superadmin} planName={sub?.plan.name} trialDaysLeft={trialDaysLeft} />
      </aside>
      <Topbar
        sections={sections}
        org={ctx.org}
        memberships={ctx.memberships}
        user={{ name: ctx.profile.full_name, email: ctx.user.email, role: ctx.role }}
        notifications={notifications}
        isSuperadmin={ctx.profile.is_superadmin}
        planName={sub?.plan.name}
        trialDaysLeft={trialDaysLeft}
      />
      <BillingBanner sub={sub} canManage={ctx.permissions.has("billing.manage")} trialDaysLeft={trialDaysLeft} />
      <main className="mx-auto w-full max-w-[1400px] px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      <Suspense><Flash /></Suspense>
    </div>
  );
}
