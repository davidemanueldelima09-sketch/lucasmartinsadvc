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
