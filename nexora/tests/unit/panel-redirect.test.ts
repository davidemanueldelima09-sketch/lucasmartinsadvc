import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn(), cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const { panelRedirect } = await import("@/lib/auth/context");

const plan = { id: "p", code: "pro", name: "Pro", rank: 2, max_users: 5 };
const past = new Date(Date.now() - 60_000).toISOString();
const future = new Date(Date.now() + 86_400_000).toISOString();
const trial = (ends: string) => ({ id: "s", status: "trialing", cycle: "monthly", trial_ends_at: ends, current_period_end: ends, plan });
const done = { onboarding_completed_at: past };

describe("panelRedirect", () => {
  it("teste vencido vai para /app/bloqueado", () => {
    expect(panelRedirect({ subscription: trial(past), org: done }, "/app")).toBe("/app/bloqueado");
    expect(panelRedirect({ subscription: null, org: done }, "/app/crm/clientes")).toBe("/app/bloqueado");
  });
  it("páginas liberadas abrem mesmo bloqueado (sem loop)", () => {
    for (const p of ["/app/bloqueado", "/app/configuracoes/assinatura", "/app/configuracoes/privacidade"]) {
      expect(panelRedirect({ subscription: trial(past), org: done }, p)).toBeNull();
    }
  });
  it("sem pagamento e sem onboarding vai para o pagamento; teste válido sem onboarding vai para módulos", () => {
    expect(panelRedirect({ subscription: null, org: { onboarding_completed_at: null } }, "/app")).toBe("/onboarding/pagamento");
    expect(panelRedirect({ subscription: trial(future), org: { onboarding_completed_at: null } }, "/app")).toBe("/onboarding/modulos");
  });
  it("teste válido com onboarding abre o painel", () => {
    expect(panelRedirect({ subscription: trial(future), org: done }, "/app")).toBeNull();
  });
});
