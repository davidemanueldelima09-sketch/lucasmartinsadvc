"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { asaas } from "@/lib/integrations/asaas";
import { processStoredEvent } from "@/lib/integrations/asaas/webhook";
import { webhookEventSchema } from "@/lib/integrations/asaas/events";
import { supabaseEventStore } from "@/lib/integrations/asaas/store";
import { supabaseBillingRepository } from "@/lib/integrations/asaas/repository";

const UUID = z.string().uuid();

async function audit(actor: string, summary: string, entity: string, entityId?: string, org?: string | null) {
  await createAdminClient().from("audit_logs").insert({ actor_id: actor, organization_id: org ?? null, action: "admin", entity, entity_id: entityId ?? null, summary });
}

function back(path: string, err?: string): never {
  revalidatePath(path);
  redirect(err ? `${path}?erro=${encodeURIComponent(err)}` : `${path}?ok=updated`);
}

export async function setOrganizationStatus(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const status = z.enum(["active", "suspended"]).parse(fd.get("status"));
  const { error } = await createAdminClient().from("organizations").update({ status }).eq("id", id);
  if (error) back(`/admin/empresas/${id}`, "Falha ao atualizar a empresa.");
  await audit(admin.id, `Empresa ${status === "suspended" ? "suspensa" : "reativada"}`, "organizations", id, id);
  back(`/admin/empresas/${id}`);
}

const planSchema = z.object({
  id: UUID,
  price_monthly: z.coerce.number().min(0).max(100000),
  price_yearly: z.coerce.number().min(0).max(1000000),
  max_users: z.coerce.number().int().min(1).max(100000),
  trial_days: z.coerce.number().int().min(0).max(60),
  is_active: z.preprocess((v) => v === "on", z.boolean()),
  is_public: z.preprocess((v) => v === "on", z.boolean()),
});

export async function updatePlan(fd: FormData) {
  const admin = await requireSuperadmin();
  const parsed = planSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) back("/admin/planos", "Valores inválidos.");
  const { id, ...patch } = parsed.data;
  const { error } = await createAdminClient().from("plans").update(patch).eq("id", id);
  if (error) back("/admin/planos", "Falha ao salvar o plano.");
  await audit(admin.id, `Plano atualizado: ${JSON.stringify(patch)}`, "plans", id);
  back("/admin/planos");
}

const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/),
  description: z.string().trim().max(200).optional(),
  kind: z.enum(["percent", "amount"]),
  value: z.coerce.number().positive(),
  max_redemptions: z.preprocess((v) => (v === "" ? null : v), z.coerce.number().int().positive().nullable()),
  valid_until: z.preprocess((v) => (v === "" ? null : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()),
});

export async function createCoupon(fd: FormData) {
  const admin = await requireSuperadmin();
  const p = couponSchema.safeParse(Object.fromEntries(fd));
  if (!p.success || (p.data.kind === "percent" && p.data.value > 100)) back("/admin/cupons", "Dados do cupom inválidos.");
  const d = p.data;
  const { data, error } = await createAdminClient().from("coupons").insert({
    code: d.code, description: d.description || null,
    percent_off: d.kind === "percent" ? Math.round(d.value) : null, amount_off: d.kind === "amount" ? d.value : null,
    max_redemptions: d.max_redemptions, valid_until: d.valid_until ? `${d.valid_until}T23:59:59-03:00` : null,
  }).select("id").single();
  if (error) back("/admin/cupons", error.code === "23505" ? "Já existe um cupom com este código." : "Falha ao criar o cupom.");
  await audit(admin.id, `Cupom criado: ${d.code}`, "coupons", data!.id);
  back("/admin/cupons");
}

export async function toggleCoupon(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const active = fd.get("active") === "true";
  await createAdminClient().from("coupons").update({ is_active: active }).eq("id", id);
  await audit(admin.id, `Cupom ${active ? "reativado" : "desativado"}`, "coupons", id);
  back("/admin/cupons");
}

export async function reprocessWebhook(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const db = createAdminClient();
  const { data: row } = await db.from("asaas_webhook_events").select("event_id, payload, status").eq("id", id).single();
  if (!row || row.status === "processed") back("/admin/webhooks", "Evento não pode ser reprocessado.");
  const evt = webhookEventSchema.safeParse(row.payload);
  if (!evt.success) back("/admin/webhooks", "Payload armazenado é inválido.");
  const out = await processStoredEvent(evt.data, supabaseEventStore(), supabaseBillingRepository());
  await audit(admin.id, `Webhook ${row.event_id} reprocessado → ${String(out.body.status)}`, "asaas_webhook_events", id);
  back("/admin/webhooks", out.body.status === "failed" ? "Reprocessado, mas falhou novamente. Veja o erro." : undefined);
}

export async function setContactStatus(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const status = z.enum(["new", "in_progress", "closed"]).parse(fd.get("status"));
  await createAdminClient().from("contact_requests").update({ status }).eq("id", id);
  await audit(admin.id, `Contato marcado como ${status}`, "contact_requests", id);
  back("/admin/contatos");
}

export async function runExpiration() {
  const admin = await requireSuperadmin();
  const { data } = await createAdminClient().rpc("expire_subscriptions");
  await audit(admin.id, `Expiração de assinaturas executada (${data ?? 0} alteradas)`, "subscriptions");
  back("/admin/assinaturas");
}

// ---------------- Programa de indicação e parceiros ----------------

export async function decidePartner(fd: FormData) {
  const admin = await requireSuperadmin();
  const userId = UUID.parse(fd.get("user_id"));
  const status = z.enum(["approved", "rejected"]).parse(fd.get("status"));
  const { error } = await createAdminClient().from("partners").update({ status, decided_at: new Date().toISOString() }).eq("user_id", userId);
  if (error) back("/admin/parceiros", "Falha ao atualizar o parceiro.");
  await audit(admin.id, `Parceiro ${status === "approved" ? "aprovado" : "recusado"}`, "partners", userId);
  back("/admin/parceiros");
}

/** Comissão paga por fora (PIX) — aqui só registra. */
export async function markCommissionPaid(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const { data, error } = await createAdminClient().from("partner_commissions")
    .update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id).eq("status", "pending").select("amount").maybeSingle();
  if (error || !data) back("/admin/parceiros", "Comissão não encontrada ou já processada.");
  await audit(admin.id, `Comissão de parceiro marcada como paga (R$ ${data.amount})`, "partner_commissions", id);
  back("/admin/parceiros");
}

function addOneMonth(isoDate: string) {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, last))).toISOString().slice(0, 10);
}

/**
 * Concede o mês grátis a quem indicou: se a empresa paga pelo Asaas, adia em 1 mês a cobrança
 * pendente e o próximo vencimento da assinatura; se ainda está em avaliação, estende o período em 30 dias.
 */
export async function grantReferralReward(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const db = createAdminClient();
  const { data: ref } = await db.from("referrals").select("id, reward_status, referral_codes!inner(kind, organization_id)").eq("id", id).maybeSingle();
  const orgId = ref?.referral_codes.organization_id;
  if (!ref || ref.reward_status !== "pending" || ref.referral_codes.kind !== "customer" || !orgId) back("/admin/parceiros", "Recompensa indisponível.");

  const { data: sub } = await db.from("subscriptions").select("id, status, asaas_subscription_id, trial_ends_at, current_period_end").eq("organization_id", orgId).maybeSingle();
  if (!sub) back("/admin/parceiros", "A empresa que indicou não tem assinatura.");
  let how: string;

  if (sub.asaas_subscription_id && (sub.status === "active" || sub.status === "past_due")) {
    const client = asaas();
    if (!client) back("/admin/parceiros", "Integração Asaas não configurada.");
    try {
      const remote = await client.getSubscription(sub.asaas_subscription_id);
      const payments = await client.listSubscriptionPayments(sub.asaas_subscription_id);
      for (const p of payments.data.filter((p) => p.status === "PENDING" && !p.deleted)) {
        await client.updatePaymentDueDate(p.id, addOneMonth(p.dueDate));
      }
      await client.updateSubscription(sub.asaas_subscription_id, { nextDueDate: addOneMonth(remote.nextDueDate) });
    } catch {
      back("/admin/parceiros", "O Asaas recusou a alteração. Nada foi marcado como concedido.");
    }
    if (sub.current_period_end) await db.from("subscriptions").update({ current_period_end: addOneMonth(sub.current_period_end) }).eq("id", sub.id);
    how = "vencimento adiado em 1 mês no Asaas";
  } else if (sub.status === "trialing" && sub.trial_ends_at) {
    const plus = (v: string | null) => (v ? new Date(new Date(v).getTime() + 30 * 86_400_000).toISOString() : v);
    await db.from("subscriptions").update({ trial_ends_at: plus(sub.trial_ends_at), current_period_end: plus(sub.current_period_end) }).eq("id", sub.id);
    how = "avaliação estendida em 30 dias";
  } else {
    back("/admin/parceiros", "A empresa que indicou não está ativa: conceda quando ela reativar o plano.");
  }

  await db.from("referrals").update({ reward_status: "granted", rewarded_at: new Date().toISOString() }).eq("id", id);
  await audit(admin.id, `Mês grátis por indicação concedido (${how})`, "referrals", id, orgId);
  back("/admin/parceiros");
}

/** Roda o repasse PIX agora (mesmas regras do agendamento mensal, mesmo com o automático desligado). */
export async function runPayoutsNow() {
  const admin = await requireSuperadmin();
  const { runPartnerPayouts } = await import("@/lib/billing/partner-payouts");
  const r = await runPartnerPayouts({ force: true });
  await audit(admin.id, `Repasse manual de comissões: ${r.sent} enviado(s), ${r.failed} recusado(s), ${r.unknown} a conferir`, "partner_payouts");
  if (r.skipped) back("/admin/parceiros", r.skipped);
  if (!r.sent && !r.failed && !r.unknown) back("/admin/parceiros", r.overLimit ? "Só há repasses acima do limite: pague via PIX e marque como pagos." : "Nenhuma comissão elegível (precisa ter 30+ dias).");
  back("/admin/parceiros", r.failed || r.unknown ? `${r.sent} enviado(s), ${r.failed} recusado(s), ${r.unknown} a conferir no Asaas.` : undefined);
}

/** Repasse sem resposta do Asaas: o superadmin confere no extrato e informa o resultado. */
export async function resolvePayout(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const status = z.enum(["sent", "failed"]).parse(fd.get("status"));
  const { error } = await createAdminClient().rpc("finish_partner_payout", { p_payout: id, p_status: status, p_error: status === "failed" ? "Conferido manualmente: não enviado" : undefined });
  if (error) back("/admin/parceiros", "Repasse já finalizado.");
  await audit(admin.id, `Repasse conferido manualmente: ${status === "sent" ? "enviado" : "não enviado"}`, "partner_payouts", id);
  back("/admin/parceiros");
}
