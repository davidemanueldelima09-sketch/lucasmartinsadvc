import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Permission, Role } from "./permissions";

export const ORG_COOKIE = "nx_org";

export type OrgContext = {
  user: { id: string; email: string };
  profile: { full_name: string; is_superadmin: boolean; avatar_url: string | null };
  org: {
    id: string;
    name: string;
    slug: string;
    segment_id: string | null;
    niche: string | null;
    onboarding_completed_at: string | null;
    status: string;
    logo_url: string | null;
  };
  role: Role;
  permissions: Set<string>;
  modules: Set<string>;
  subscription: {
    id: string;
    status: string;
    cycle: string;
    trial_ends_at: string | null;
    current_period_end: string | null;
    plan: { id: string; code: string; name: string; rank: number; max_users: number };
  } | null;
  memberships: { id: string; name: string; slug: string; role: Role }[];
};

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Resolve a organização ativa. Ordem: subdomínio (header do proxy) →
 * cookie → última usada → primeira associação. Sempre validada contra
 * as associações reais do usuário (nunca confia em input do cliente).
 */
export const getOrgContext = cache(async (): Promise<OrgContext | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("full_name, is_superadmin, avatar_url, last_organization_id").eq("id", user.id).single(),
    supabase
      .from("organization_members")
      .select("role, organizations!inner(id, name, slug, segment_id, niche, onboarding_completed_at, status, logo_url)")
      .eq("user_id", user.id)
      .eq("status", "active"),
  ]);

  const orgs = (memberships ?? [])
    .map((m) => ({ role: m.role as Role, org: m.organizations }))
    .filter((m) => m.org && m.org.status !== "canceled");
  if (!orgs.length) {
    return null;
  }

  const h = await headers();
  const c = await cookies();
  const slugFromHost = h.get("x-nexora-org");
  const fromCookie = c.get(ORG_COOKIE)?.value;

  const pick =
    (slugFromHost && orgs.find((m) => m.org.slug === slugFromHost)) ||
    (fromCookie && orgs.find((m) => m.org.id === fromCookie)) ||
    (profile?.last_organization_id && orgs.find((m) => m.org.id === profile.last_organization_id)) ||
    orgs[0];

  const orgId = pick.org.id;
  const [{ data: perms }, { data: mods }, { data: sub }] = await Promise.all([
    supabase.from("role_permissions").select("permission_key").eq("role", pick.role),
    supabase.from("organization_modules").select("enabled, modules!inner(key)").eq("organization_id", orgId).eq("enabled", true),
    supabase
      .from("subscriptions")
      .select("id, status, cycle, trial_ends_at, current_period_end, plans!inner(id, code, name, rank, max_users)")
      .eq("organization_id", orgId)
      .in("status", ["trialing", "pending", "active", "past_due"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    user: { id: user.id, email: user.email ?? "" },
    profile: {
      full_name: profile?.full_name ?? "",
      is_superadmin: Boolean(profile?.is_superadmin),
      avatar_url: profile?.avatar_url ?? null,
    },
    org: pick.org,
    role: pick.role,
    permissions: new Set((perms ?? []).map((p) => p.permission_key)),
    modules: new Set((mods ?? []).map((m) => m.modules.key)),
    subscription: sub
      ? {
          id: sub.id,
          status: sub.status,
          cycle: sub.cycle,
          trial_ends_at: sub.trial_ends_at,
          current_period_end: sub.current_period_end,
          plan: sub.plans,
        }
      : null,
    memberships: orgs.map((m) => ({ id: m.org.id, name: m.org.name, slug: m.org.slug, role: m.role })),
  };
});

/** Exige usuário autenticado com organização. Redireciona para onboarding quando não há empresa. */
export async function requireOrg(): Promise<OrgContext> {
  await requireUser();
  const ctx = await getOrgContext();
  if (!ctx) redirect("/onboarding");
  return ctx;
}

export async function requirePermission(perm: Permission): Promise<OrgContext> {
  const ctx = await requireOrg();
  if (!ctx.permissions.has(perm)) redirect("/app?erro=permissao");
  return ctx;
}

export async function requireModule(moduleKey: string, perm?: Permission): Promise<OrgContext> {
  const ctx = perm ? await requirePermission(perm) : await requireOrg();
  if (!ctx.modules.has(moduleKey)) redirect(`/app/configuracoes/modulos?ativar=${moduleKey}`);
  return ctx;
}

/** Assinatura que permite operar (trial válido, ativa ou em atraso dentro da carência). */
export function subscriptionAllowsAccess(sub: OrgContext["subscription"]) {
  if (!sub) return false;
  // Espelha public.org_can_write() no banco — o banco é quem de fato bloqueia.
  const now = Date.now();
  const trialOk = !!sub.trial_ends_at && new Date(sub.trial_ends_at).getTime() > now;
  if (sub.status === "active") return true;
  if (sub.status === "trialing" || sub.status === "pending") return trialOk;
  if (sub.status === "past_due") return !sub.current_period_end || new Date(sub.current_period_end).getTime() > now - 7 * 86400000;
  return false;
}

/** Páginas do painel que abrem mesmo sem acesso (cobrança, perfil, privacidade/exportação). */
export const OPEN_WHEN_BLOCKED = ["/app/bloqueado", "/app/configuracoes/assinatura", "/app/configuracoes/perfil", "/app/configuracoes/privacidade"];

/**
 * Para onde mandar quem tenta abrir `path` no painel, ou null se pode abrir.
 * Usado pelo layout do painel e pelo login (que redireciona direto ao destino final:
 * um redirect do layout dentro da server action de login deixava o navegador em loop).
 */
export function panelRedirect(
  ctx: { subscription: OrgContext["subscription"]; org: { onboarding_completed_at: string | null } },
  path: string,
): string | null {
  const open = OPEN_WHEN_BLOCKED.some((p) => path === p || path.startsWith(`${p}/`));
  if (open) return null;
  if (!subscriptionAllowsAccess(ctx.subscription)) return ctx.org.onboarding_completed_at ? "/app/bloqueado" : "/onboarding/pagamento";
  if (!ctx.org.onboarding_completed_at) return "/onboarding/modulos";
  return null;
}
