import { redirect } from "next/navigation";
import { requireOrg, subscriptionAllowsAccess } from "@/lib/auth/context";
import { moduleChoices } from "@/lib/modules";
import { ModulePicker } from "@/components/app/module-picker";
import { Steps } from "../page";
import { getOrgNiche } from "@/lib/org-niche";
import { NichePanelPreview } from "@/components/app/niche-panel-preview";
import { nicheForModules, nicheUsesPeople } from "@/lib/niches";
import { PlanGapNotice } from "@/components/app/plan-gap-notice";

export const metadata = { title: "Escolha seus módulos" };

export default async function ModulesOnboarding() {
  const ctx = await requireOrg();
  // Sem teste válido nem pagamento confirmado, o próximo passo é pagar
  if (!subscriptionAllowsAccess(ctx.subscription)) redirect("/onboarding/pagamento");
  const paid = ctx.subscription?.status === "active";
  const niche = await getOrgNiche(ctx.org.id);
  const planRank = ctx.subscription?.plan.rank ?? 0;
  const choices = await moduleChoices(ctx.org.id, ctx.org.segment_id, niche && {
    keys: [...new Set(niche.actions.map((a) => a.module))],
    // Pessoas (dentistas, barbeiros, professores…) só conta como essencial quando o plano inclui: fora dele não vira aviso de upgrade
    keysInPlan: nicheUsesPeople(niche) ? ["people"] : [],
    planRank,
    reason: `Usado no painel de ${niche.name.toLowerCase()}`,
  });
  const inPlan = new Set(choices.filter((c) => c.min_plan_rank <= planRank).map((c) => c.key));
  // Essenciais do nicho/segmento que o plano atual não libera (ex.: Produção da padaria no Pro)
  const missing = choices.filter((c) => c.level === "essential" && !c.is_core && c.min_plan_rank > planRank);
  return (
    <>
      <Steps current={paid ? 4 : 3} subscribe={paid} />
      <h1 className="mt-8 text-[28px] font-semibold tracking-[-0.03em]">Recomendamos estes módulos para você</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-muted">
        Os essenciais do seu segmento já estão selecionados. Marque os recomendados que fizerem sentido.{" "}
        {paid ? <>Pagamento confirmado — seu plano <strong className="text-foreground">{ctx.subscription?.plan.name}</strong> está ativo.</>
          : <>Durante o teste você usa o plano <strong className="text-foreground">{ctx.subscription?.plan.name}</strong>; nada é cobrado sem sua confirmação.</>}
      </p>
      {missing.length > 0 && <PlanGapNotice modules={missing} trial={!paid} className="mt-6" />}
      {niche && <NichePanelPreview niche={nicheForModules(niche, (m) => inPlan.has(m))} className="mt-6" />}
      <ModulePicker choices={choices} planRank={planRank} onboarding />
    </>
  );
}
