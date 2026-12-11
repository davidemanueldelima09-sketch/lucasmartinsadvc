import { redirect } from "next/navigation";
import { CreditCard, ExternalLink, PlugZap, Receipt } from "lucide-react";
import { requireOrg, subscriptionAllowsAccess } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { isAsaasConfigured, env } from "@/lib/env";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ConfirmButton } from "@/components/resource/delete-button";
import { cancelSubscription, withdrawSubscription } from "@/lib/actions/billing";
import { withdrawalEligibility } from "@/lib/billing/withdrawal";
import { date, money } from "@/lib/utils/format";
import { PlanPicker } from "./plan-picker";
import { getOrgNiche } from "@/lib/org-niche";
import { nicheForModules } from "@/lib/niches";
import { NichePanelPreview } from "@/components/app/niche-panel-preview";
import { cookies } from "next/headers";
import { PLAN_INTENT_COOKIE, readPlanIntentCookie } from "@/lib/plan-intent";

export const metadata = { title: "Plano e cobrança" };

const SUB_STATUS: Record<string, [string, BadgeTone]> = {
  trialing: ["Em avaliação", "purple"], pending: ["Aguardando pagamento", "yellow"], active: ["Ativa", "green"],
  past_due: ["Pagamento em atraso", "red"], canceled: ["Cancelada", "neutral"], expired: ["Expirada", "neutral"],
};
const TX_STATUS: Record<string, [string, BadgeTone]> = {
  pending: ["Pendente", "yellow"], confirmed: ["Confirmado", "green"], received: ["Recebido", "green"], overdue: ["Vencido", "red"],
  refunded: ["Estornado", "neutral"], refund_requested: ["Estorno solicitado", "neutral"], chargeback: ["Contestação", "red"], canceled: ["Cancelado", "neutral"], failed: ["Recusado", "red"],
};
const METHOD: Record<string, string> = { PIX: "PIX", BOLETO: "Boleto", CREDIT_CARD: "Cartão", UNDEFINED: "A definir" };

export default async function BillingPage() {
  const ctx = await requireOrg();
  if (!ctx.permissions.has("billing.read")) redirect("/app/configuracoes?erro=permissao");
  const canManage = ctx.permissions.has("billing.manage");
  const supabase = await createClient();
  // Plano escolhido no site antes do cadastro: só pré-seleciona, nunca contrata.
  const intent = readPlanIntentCookie((await cookies()).get(PLAN_INTENT_COOKIE)?.value);

  const [{ data: plans }, { data: features }, { data: sub }, { data: txs }, { data: invoices }, { data: org }] = await Promise.all([
    supabase.from("plans").select("id, code, name, description, rank, price_monthly, price_yearly, max_users, highlight").order("rank"),
    supabase.from("plan_features").select("plan_id, label, sort_order").order("sort_order"),
    supabase.from("subscriptions").select("id, status, cycle, price, trial_ends_at, current_period_end, cancel_at_period_end, billing_type, asaas_subscription_id, plans!inner(code, name, rank)")
      .eq("organization_id", ctx.org.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("payment_transactions").select("id, status, billing_type, value, due_date, paid_at, invoice_url, description").eq("organization_id", ctx.org.id).order("created_at", { ascending: false }).limit(24),
    supabase.from("invoices").select("id, number, amount, status, period_start, period_end, issued_at, url").eq("organization_id", ctx.org.id).order("issued_at", { ascending: false }).limit(24),
    supabase.from("organizations").select("document").eq("id", ctx.org.id).single(),
  ]);

  const configured = isAsaasConfigured();
  const [statusLabel, statusTone] = sub ? SUB_STATUS[sub.status] ?? [sub.status, "neutral"] : ["Sem plano", "neutral" as BadgeTone];
  const paid = Boolean(sub?.asaas_subscription_id && (sub.status === "active" || sub.status === "past_due"));
  const niche = paid ? undefined : await getOrgNiche(ctx.org.id);
  const live = sub && ["trialing", "pending", "active", "past_due"].includes(sub.status);
  const pendingTx = txs?.find((t) => t.status === "pending" || t.status === "overdue");
  const withdrawal = canManage ? await withdrawalEligibility(ctx.org.id) : null;
  // Teste/espera vencidos: o painel está bloqueado e a pessoa veio aqui para assinar.
  const blocked = !subscriptionAllowsAccess(ctx.subscription);
  const trialEnded = blocked && !paid && sub?.status === "trialing";
  const [badgeLabel, badgeTone]: [string, BadgeTone] = trialEnded ? ["Teste encerrado", "red"] : [statusLabel, statusTone];
  // Quem ainda não paga vê "Contratar plano" primeiro (exceto com cobrança em aberto, que vem antes).
  const pickerFirst = canManage && !paid && !pendingTx?.invoice_url;

  const picker = canManage && (
    <div id="contratar" className="scroll-mt-20">
      <PlanPicker
        plans={(plans ?? []).map((p) => ({ ...p, price_monthly: Number(p.price_monthly), price_yearly: Number(p.price_yearly), features: (features ?? []).filter((f) => f.plan_id === p.id).map((f) => f.label) }))}
        currentCode={live ? sub?.plans.code ?? null : null}
        currentCycle={(sub?.cycle as "monthly" | "yearly") ?? "monthly"}
        intent={!paid && intent && (plans ?? []).some((p) => p.code === intent.plan) ? intent : null}
        mode={paid ? "change" : "checkout"}
        configured={configured}
        defaultDocument={org?.document ?? ""}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      {!configured && (
        <div className="flex items-start gap-3 rounded-xl border border-[#ffe500]/50 bg-warning-soft p-4 text-[13px] text-warning-ink">
          <PlugZap className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">Integração Asaas pendente de configuração</p>
            <p className="mt-0.5 opacity-90">Defina <code className="font-mono">ASAAS_API_KEY</code> e <code className="font-mono">ASAAS_WEBHOOK_TOKEN</code> no ambiente. Nenhuma cobrança é simulada: a contratação fica indisponível até lá.</p>
          </div>
        </div>
      )}

      {pickerFirst && picker}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Assinatura atual" description={configured ? `Gateway Asaas · ambiente ${env().ASAAS_ENV === "production" ? "produção" : "sandbox"}` : "Gateway Asaas não configurado"} />
          <CardBody>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-[26px] font-semibold tracking-[-0.03em]">{sub?.plans.name ?? "—"}</p>
                  <Badge tone={badgeTone} dot>{badgeLabel}</Badge>
                  {sub?.cancel_at_period_end && <Badge tone="yellow">Não renova</Badge>}
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  {sub ? `${money(sub.price)} / ${sub.cycle === "yearly" ? "ano" : "mês"}` : "Nenhum plano contratado"}
                  {sub?.billing_type ? ` · ${METHOD[sub.billing_type] ?? sub.billing_type}` : ""}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-[13px]">
                {sub?.status === "trialing" && sub.trial_ends_at && (<><dt className="text-muted">{trialEnded ? "Teste terminou em" : "Avaliação até"}</dt><dd className="font-medium tabular">{date(sub.trial_ends_at)}</dd></>)}
                {sub?.current_period_end && sub.status !== "trialing" && (<><dt className="text-muted">{sub.cancel_at_period_end ? "Acesso até" : "Próxima renovação"}</dt><dd className="font-medium tabular">{date(sub.current_period_end)}</dd></>)}
              </dl>
            </div>
            {pendingTx?.invoice_url && (
              <a href={pendingTx.invoice_url} target="_blank" rel="noopener noreferrer" className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary-soft px-4 py-3 text-[13px] text-primary-ink hover:border-primary/60">
                <span><strong>Cobrança {pendingTx.status === "overdue" ? "vencida" : "em aberto"}</strong> de {money(pendingTx.value)} — pague por PIX, boleto ou cartão na página segura do Asaas.</span>
                <ExternalLink className="size-4 shrink-0" />
              </a>
            )}
            {withdrawal && (
              <div className="mt-5 flex flex-col gap-3 rounded-lg border border-border bg-surface-2 p-4 text-[13px] sm:flex-row sm:items-center sm:justify-between">
                <p className="text-muted"><strong className="text-foreground">Direito de arrependimento:</strong> até {date(withdrawal.deadline)} você pode desistir e receber de volta {money(Number(withdrawal.value))}.</p>
                <ConfirmButton
                  action={withdrawSubscription}
                  hidden={{}}
                  label="Desistir e receber reembolso"
                  title="Desistir da assinatura?"
                  description={`Estornamos ${money(Number(withdrawal.value))} pelo Asaas (o prazo de devolução depende da forma de pagamento) e a assinatura é cancelada agora. Seus dados continuam disponíveis para exportação.`}
                  confirmLabel="Confirmar desistência"
                  triggerVariant="outline"
                  icon={null}
                />
              </div>
            )}
            {canManage && live && !trialEnded && !sub?.cancel_at_period_end && (
              <div className="mt-5 flex justify-end border-t border-border pt-4">
                <ConfirmButton
                  action={cancelSubscription}
                  hidden={{}}
                  label="Cancelar assinatura"
                  title="Cancelar a assinatura?"
                  description={paid ? "As próximas cobranças serão interrompidas. Você mantém o acesso até o fim do período já pago." : "O período de avaliação será encerrado agora."}
                  confirmLabel="Confirmar cancelamento"
                  triggerVariant="ghost"
                  icon={null}
                />
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Pagamento seguro" />
          <CardBody className="space-y-3 text-[13px] text-muted">
            <p className="flex gap-2"><CreditCard className="size-4 shrink-0 text-foreground" /> PIX, boleto e cartão processados pelo Asaas. Os dados do cartão nunca passam pelos servidores do NEXORA.</p>
            <p className="flex gap-2"><Receipt className="size-4 shrink-0 text-foreground" /> A assinatura só é ativada depois da confirmação do pagamento pelo gateway.</p>
          </CardBody>
        </Card>
      </div>

      {!pickerFirst && picker}

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Histórico de pagamentos" />
          {txs?.length ? (
            <Table>
              <THead><TR className="hover:bg-transparent"><TH>Vencimento</TH><TH>Meio</TH><TH>Situação</TH><TH className="text-right">Valor</TH><TH /></TR></THead>
              <TBody>
                {txs.map((t) => {
                  const [l, tone] = TX_STATUS[t.status] ?? [t.status, "neutral" as BadgeTone];
                  return (
                    <TR key={t.id}>
                      <TD className="tabular text-[13px]">{date(t.due_date)}</TD>
                      <TD className="text-[13px]">{METHOD[t.billing_type ?? ""] ?? t.billing_type ?? "—"}</TD>
                      <TD><Badge tone={tone} dot>{l}</Badge></TD>
                      <TD className="text-right tabular text-[13px]">{money(t.value)}</TD>
                      <TD className="text-right">{t.invoice_url && <a className="text-[12.5px] font-medium text-primary-ink hover:underline" href={t.invoice_url} target="_blank" rel="noopener noreferrer">Abrir</a>}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          ) : <EmptyState icon={<Receipt />} title="Nenhum pagamento ainda" description="As cobranças geradas pelo Asaas aparecem aqui automaticamente." className="py-10" />}
        </Card>
        <Card>
          <CardHeader title="Faturas" />
          {invoices?.length ? (
            <Table>
              <THead><TR className="hover:bg-transparent"><TH>Nº</TH><TH>Período</TH><TH>Situação</TH><TH className="text-right">Valor</TH><TH /></TR></THead>
              <TBody>
                {invoices.map((i) => (
                  <TR key={i.id}>
                    <TD className="font-mono text-[12.5px]">NX-{String(i.number).padStart(6, "0")}</TD>
                    <TD className="tabular text-[13px] text-muted">{i.period_start ? `${date(i.period_start)} – ${date(i.period_end)}` : date(i.issued_at)}</TD>
                    <TD><Badge tone={i.status === "paid" ? "green" : i.status === "open" ? "yellow" : "neutral"} dot>{{ paid: "Paga", open: "Em aberto", void: "Anulada", refunded: "Estornada" }[i.status] ?? i.status}</Badge></TD>
                    <TD className="text-right tabular text-[13px]">{money(i.amount)}</TD>
                    <TD className="text-right">{i.url && <a className="text-[12.5px] font-medium text-primary-ink hover:underline" href={i.url} target="_blank" rel="noopener noreferrer">Ver</a>}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          ) : <EmptyState icon={<Receipt />} title="Nenhuma fatura emitida" className="py-10" />}
        </Card>
      </div>
      {niche && canManage && <NichePanelPreview niche={nicheForModules(niche, (m) => ctx.modules.has(m))} />}
    </div>
  );
}
