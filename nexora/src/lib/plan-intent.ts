import { z } from "zod";

/** Plano escolhido no site antes do cadastro (apenas preferência — nunca gera cobrança). */
export const PLAN_INTENT_COOKIE = "nx_plan_intent";

export const planIntentSchema = z.object({
  plan: z.string().regex(/^[a-z0-9_]{2,30}$/),
  cycle: z.enum(["monthly", "yearly"]),
});
export type PlanIntent = z.infer<typeof planIntentSchema>;

const CYCLE_ALIASES: Record<string, PlanIntent["cycle"]> = { mensal: "monthly", monthly: "monthly", anual: "yearly", yearly: "yearly" };

export function parsePlanIntent(plan: unknown, cycle: unknown): PlanIntent | null {
  const parsed = planIntentSchema.safeParse({ plan: typeof plan === "string" ? plan.toLowerCase() : plan, cycle: CYCLE_ALIASES[String(cycle ?? "mensal").toLowerCase()] ?? "monthly" });
  return parsed.success ? parsed.data : null;
}

export function readPlanIntentCookie(raw: string | undefined): PlanIntent | null {
  if (!raw) return null;
  const [plan, cycle] = raw.split(":");
  return parsePlanIntent(plan, cycle);
}

/**
 * Leva a escolha do site pela URL (ex.: no link de confirmação do e-mail), para funcionar
 * mesmo quando o cookie se perde (link aberto em outro navegador/aparelho).
 */
export function planIntentQuery(intent: PlanIntent | null, buyNow = false): string {
  const qs = new URLSearchParams();
  if (intent) {
    qs.set("plano", intent.plan);
    qs.set("ciclo", intent.cycle === "yearly" ? "anual" : "mensal");
  }
  if (buyNow) qs.set("assinar", "1");
  const out = qs.toString();
  return out ? `?${out}` : "";
}

/** Marca que o visitante clicou em "Assinar agora": após o onboarding, abre a tela de pagamento. */
export const BUY_NOW_COOKIE = "nx_buy_now";

export const intentCookieOptions = {
  httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7,
};

/** Escolha feita no início do onboarding: testar grátis o plano ou assinar já. */
export const START_COOKIE = "nx_start";
export type StartMode = "trial" | "subscribe";
export function readStartCookie(raw: string | undefined): StartMode | null {
  return raw === "trial" || raw === "subscribe" ? raw : null;
}
