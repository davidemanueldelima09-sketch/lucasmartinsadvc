import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getOrgContext, requireUser } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { BUY_NOW_COOKIE, PLAN_INTENT_COOKIE, parsePlanIntent, readPlanIntentCookie } from "@/lib/plan-intent";
import { Steps } from "../page";
import { PlanStart } from "./plan-start";

export const metadata = { title: "Escolha seu plano" };

export default async function PlanStep({ searchParams }: { searchParams: Promise<{ nova?: string; plano?: string; ciclo?: string; assinar?: string }> }) {
  const user = await requireUser();
  const { nova, plano, ciclo, assinar } = await searchParams;
  const ctx = await getOrgContext();
  if (ctx && !nova) redirect(ctx.org.onboarding_completed_at ? "/app" : "/onboarding/modulos");
  const supabase = await createClient();
  const jar = await cookies();
  // Plano escolhido no site: vem pela URL (link de confirmação do e-mail) ou pelo cookie do cadastro.
  const intent = (plano ? parsePlanIntent(plano, ciclo) : null) ?? readPlanIntentCookie(jar.get(PLAN_INTENT_COOKIE)?.value);
  const [{ data: plans }, { data: features }, { count: owned }] = await Promise.all([
    supabase.from("plans").select("id, code, name, description, price_monthly, price_yearly, trial_days, highlight").eq("is_active", true).order("rank"),
    supabase.from("plan_features").select("plan_id, label, sort_order").order("sort_order"),
    supabase.from("organizations").select("id", { count: "exact", head: true }).eq("created_by", user.id),
  ]);
  const preferred = intent && (plans ?? []).some((p) => p.code === intent.plan) ? intent.plan : undefined;
  return (
    <>
      <Steps current={1} />
      <h1 className="mt-8 text-[28px] font-semibold tracking-[-0.03em]">Como você quer começar?</h1>
      <p className="mt-2 max-w-xl text-[15px] text-muted">Teste um plano de graça ou assine agora. Depois você cadastra os dados da sua empresa.</p>
      <PlanStart
        plans={(plans ?? []).map((p) => ({ ...p, price_monthly: Number(p.price_monthly), price_yearly: Number(p.price_yearly), features: (features ?? []).filter((f) => f.plan_id === p.id).map((f) => f.label) }))}
        trialAvailable={!owned}
        preferred={preferred}
        defaultCycle={intent?.cycle ?? "monthly"}
        buyNow={assinar === "1" || Boolean(jar.get(BUY_NOW_COOKIE))}
      />
    </>
  );
}
