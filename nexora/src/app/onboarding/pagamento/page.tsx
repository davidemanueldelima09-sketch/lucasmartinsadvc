import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ExternalLink, Lock, RefreshCw } from "lucide-react";
import { requireOrg, subscriptionAllowsAccess } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { isAsaasConfigured } from "@/lib/env";
import { PLAN_INTENT_COOKIE, readPlanIntentCookie } from "@/lib/plan-intent";
import { PlanPicker } from "@/app/app/configuracoes/assinatura/plan-picker";
import { money } from "@/lib/utils/format";
import { Steps } from "../page";
import { getOrgNiche } from "@/lib/org-niche";
import { NichePanelPreview } from "@/components/app/niche-panel-preview";

export const metadata = { title: "Pagamento" };

/** Assinar agora (ou teste encerrado antes de concluir o onboarding): o painel só abre com o pagamento confirmado. */
export default async function PaymentStep() {
  const ctx = await requireOrg();
  if (subscriptionAllowsAccess(ctx.subscription)) redirect(ctx.org.onboarding_completed_at ? "/app" : "/onboarding/modulos");
  const supabase = await createClient();
  const intent = readPlanIntentCookie((await cookies()).get(PLAN_INTENT_COOKIE)?.value);
  const [{ data: plans }, { data: features }, { data: org }, { data: tx }] = await Promise.all([
    supabase.from("plans").select("id, code, name, description, rank, price_monthly, price_yearly, max_users, highlight").eq("is_active", true).order("rank"),
    supabase.from("plan_features").select("plan_id, label, sort_order").order("sort_order"),
    supabase.from("organizations").select("document").eq("id", ctx.org.id).single(),
    supabase.from("payment_transactions").select("value, invoice_url, status").eq("organization_id", ctx.org.id).in("status", ["pending", "overdue"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const canPay = ctx.permissions.has("billing.manage");
  const niche = await getOrgNiche(ctx.org.id);

  return (
    <>
      <Steps current={3} subscribe />
      <h1 className="mt-8 text-[28px] font-semibold tracking-[-0.03em]">Falta só o pagamento</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-muted">
        <Lock className="mr-1 inline size-4 align-[-2px]" /> O painel de <strong className="text-foreground">{ctx.org.name}</strong> é liberado assim que o pagamento for confirmado. PIX confirma em segundos; boleto em até 3 dias úteis.
      </p>

      {tx?.invoice_url && (
        <a href={tx.invoice_url} target="_blank" rel="noopener noreferrer" className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-soft px-5 py-4 text-[14px] text-primary-ink hover:border-primary/60">
          <span><strong>Cobrança em aberto</strong> de {money(Number(tx.value))} — pagar agora na página segura do Asaas</span>
          <ExternalLink className="size-4 shrink-0" />
        </a>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-4 text-[13px]">
        <Link href="/onboarding/pagamento" className="inline-flex items-center gap-1.5 font-medium text-primary-ink"><RefreshCw className="size-3.5" /> Já paguei — verificar</Link>
        <Link href="/app/configuracoes/privacidade" className="text-muted hover:text-foreground">Desistir e excluir a empresa</Link>
      </div>

      {niche && <NichePanelPreview niche={niche} className="mt-8" />}

      <div className="mt-8">
        {canPay ? (
          <PlanPicker
            plans={(plans ?? []).map((p) => ({ ...p, price_monthly: Number(p.price_monthly), price_yearly: Number(p.price_yearly), features: (features ?? []).filter((f) => f.plan_id === p.id).map((f) => f.label) }))}
            currentCode={null}
            currentCycle={intent?.cycle ?? "monthly"}
            intent={intent && (plans ?? []).some((p) => p.code === intent.plan) ? intent : null}
            mode="checkout"
            configured={isAsaasConfigured()}
            defaultDocument={org?.document ?? ""}
          />
        ) : <p className="text-[14px] text-muted">Peça ao responsável pela empresa para concluir o pagamento.</p>}
      </div>
    </>
  );
}
