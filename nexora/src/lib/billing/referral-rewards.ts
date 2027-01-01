import "server-only";
import { asaas } from "@/lib/integrations/asaas";
import { createAdminClient } from "@/lib/supabase/admin";

/** Mês grátis só depois do prazo de arrependimento da indicada (7 dias + 1 de folga). */
export const REWARD_WAIT_DAYS = 8;

export function addOneMonth(isoDate: string) {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, last))).toISOString().slice(0, 10);
}

export type RewardResult = { ok: true; how: string; orgId: string } | { ok: false; error: string; retry?: boolean };

/**
 * Concede 1 mês grátis a quem indicou: se paga pelo Asaas, adia em 1 mês a cobrança pendente e o
 * próximo vencimento; se ainda está em teste, estende o teste em 30 dias. Idempotente (só "pending").
 */
export async function grantReward(referralId: string): Promise<RewardResult> {
  const db = createAdminClient();
  const { data: ref } = await db.from("referrals").select("id, reward_status, referral_codes!inner(kind, organization_id)").eq("id", referralId).maybeSingle();
  const orgId = ref?.referral_codes.organization_id;
  if (!ref || ref.reward_status !== "pending" || ref.referral_codes.kind !== "customer" || !orgId) return { ok: false, error: "Recompensa indisponível." };

  const { data: sub } = await db.from("subscriptions").select("id, status, asaas_subscription_id, trial_ends_at, current_period_end").eq("organization_id", orgId).maybeSingle();
  if (!sub) return { ok: false, error: "A empresa que indicou não tem assinatura." };
  let how: string;

  if (sub.asaas_subscription_id && (sub.status === "active" || sub.status === "past_due")) {
    const client = asaas();
    if (!client) return { ok: false, error: "Integração Asaas não configurada.", retry: true };
    try {
      const remote = await client.getSubscription(sub.asaas_subscription_id);
      const payments = await client.listSubscriptionPayments(sub.asaas_subscription_id);
      for (const p of payments.data.filter((p) => p.status === "PENDING" && !p.deleted)) {
        await client.updatePaymentDueDate(p.id, addOneMonth(p.dueDate));
      }
      await client.updateSubscription(sub.asaas_subscription_id, { nextDueDate: addOneMonth(remote.nextDueDate) });
    } catch {
      return { ok: false, error: "O Asaas recusou a alteração. Nada foi marcado como concedido.", retry: true };
    }
    if (sub.current_period_end) await db.from("subscriptions").update({ current_period_end: addOneMonth(sub.current_period_end) }).eq("id", sub.id);
    how = "vencimento adiado em 1 mês no Asaas";
  } else if (sub.status === "trialing" && sub.trial_ends_at) {
    const plus = (v: string | null) => (v ? new Date(new Date(v).getTime() + 30 * 86_400_000).toISOString() : v);
    await db.from("subscriptions").update({ trial_ends_at: plus(sub.trial_ends_at), current_period_end: plus(sub.current_period_end) }).eq("id", sub.id);
    how = "teste estendido em 30 dias";
  } else {
    return { ok: false, error: "A empresa que indicou não está ativa: o mês grátis fica guardado até ela assinar.", retry: true };
  }

  // Marca só se ainda estiver pendente (duas execuções simultâneas não concedem duas vezes no banco)
  const { data: marked } = await db.from("referrals").update({ reward_status: "granted", rewarded_at: new Date().toISOString() })
    .eq("id", referralId).eq("reward_status", "pending").select("id").maybeSingle();
  if (!marked) return { ok: false, error: "Já concedido." };
  await db.from("audit_logs").insert({ organization_id: orgId, action: "billing", entity: "referrals", entity_id: referralId, summary: `Mês grátis por indicação concedido (${how})` });
  return { ok: true, how, orgId };
}

/** Job diário: concede sozinho os meses grátis de indicações que viraram pagantes há 8+ dias e continuam pagando. */
export async function autoGrantRewards() {
  const db = createAdminClient();
  const before = new Date(Date.now() - REWARD_WAIT_DAYS * 86_400_000).toISOString();
  const { data: rows } = await db.from("referrals").select("id, referred_org_id").eq("reward_status", "pending").lte("converted_at", before).limit(100);
  let granted = 0;
  for (const r of rows ?? []) {
    // A indicada precisa continuar pagante (não desistiu nem estornou)
    const { data: s } = await db.from("subscriptions").select("status").eq("organization_id", r.referred_org_id).maybeSingle();
    if (s?.status !== "active") continue;
    const res = await grantReward(r.id);
    if (res.ok) granted++;
  }
  return granted;
}
