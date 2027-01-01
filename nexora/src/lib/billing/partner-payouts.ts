import "server-only";
import { env } from "@/lib/env";
import { asaas, AsaasError } from "@/lib/integrations/asaas";
import { createAdminClient } from "@/lib/supabase/admin";

/** Comissão só é repassada após este prazo (cobre o arrependimento de 7 dias e contestações). */
export const PAYOUT_HOLD_DAYS = 30;
export const PAYOUT_DAY = 10;

export function payoutConfig() {
  const e = env();
  return { enabled: e.PARTNER_PAYOUT_ENABLED === "1", max: e.PARTNER_PAYOUT_MAX };
}

export type PayoutSummary = { sent: number; failed: number; unknown: number; overLimit: number; total: number; reopened?: number; skipped?: string };

type PixType = "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "EVP";

/**
 * Paga, via PIX do saldo Asaas, as comissões elegíveis de cada parceiro aprovado.
 * Cada repasse é travado no banco antes da transferência (sem pagamento em dobro);
 * falha → comissões voltam a pendentes; sem resposta → "conferir" no admin.
 */
export async function runPartnerPayouts(opts: { force?: boolean } = {}): Promise<PayoutSummary> {
  const summary: PayoutSummary = { sent: 0, failed: 0, unknown: 0, overLimit: 0, total: 0 };
  const cfg = payoutConfig();
  if (!cfg.enabled && !opts.force) return { ...summary, skipped: "Repasse automático desligado (PARTNER_PAYOUT_ENABLED)." };
  const client = asaas();
  if (!client) return { ...summary, skipped: "Integração Asaas não configurada." };

  const db = createAdminClient();
  await reconcileSentPayouts(db, client);
  const { data: partners } = await db.from("partners").select("user_id, name").eq("status", "approved");
  for (const partner of partners ?? []) {
    const { data: claim, error } = await db.rpc("claim_partner_payout", { p_partner: partner.user_id, p_hold_days: PAYOUT_HOLD_DAYS, p_max: cfg.max });
    const row = claim?.[0];
    if (error || !row) continue;
    if (row.over_limit || !row.payout_id) { summary.overLimit++; continue; }

    const { data: payout } = await db.from("partner_payouts").select("id, amount, pix_key, pix_key_type").eq("id", row.payout_id).single();
    if (!payout) continue;
    let status: "sent" | "failed" | "unknown";
    let transferId: string | null = null;
    let message: string | null = null;
    try {
      const t = await client.createPixTransfer({
        value: Number(payout.amount), pixAddressKey: payout.pix_key, pixAddressKeyType: payout.pix_key_type as PixType,
        description: `NEXORA comissão de parceiro ${payout.id.slice(0, 8)}`,
      });
      transferId = t.id;
      status = t.status === "FAILED" || t.status === "CANCELLED" ? "failed" : "sent";
      message = t.failReason ?? (t.authorized === false ? "Aguardando sua autorização no Asaas" : null);
    } catch (e) {
      // 4xx = o Asaas recusou (nada saiu). Timeout/rede/5xx = resultado incerto: não arriscar pagar de novo.
      const definitive = e instanceof AsaasError && e.status !== null && e.status >= 400 && e.status < 500;
      status = definitive ? "failed" : "unknown";
      message = e instanceof Error ? e.message : "erro desconhecido";
    }
    await db.rpc("finish_partner_payout", { p_payout: payout.id, p_status: status, p_transfer_id: transferId ?? undefined, p_error: message ?? undefined });
    await db.from("audit_logs").insert({
      action: "billing", entity: "partner_payouts", entity_id: payout.id,
      summary: `Repasse PIX de R$ ${payout.amount} para ${partner.name}: ${status === "sent" ? "enviado" : status === "failed" ? "recusado" : "sem resposta — conferir no Asaas"}`,
    });
    summary[status]++;
    if (status === "sent") summary.total += Number(payout.amount);
  }
  return summary;
}

/**
 * Confere no Asaas os repasses enviados nos últimos 45 dias: se a transferência foi cancelada
 * (ex.: não autorizada) ou falhou, as comissões voltam a pendentes para o próximo repasse.
 */
async function reconcileSentPayouts(db: ReturnType<typeof createAdminClient>, client: NonNullable<ReturnType<typeof asaas>>) {
  const since = new Date(Date.now() - 45 * 86_400_000).toISOString();
  const { data: sent } = await db.from("partner_payouts").select("id, asaas_transfer_id, amount").eq("status", "sent").gte("created_at", since).not("asaas_transfer_id", "is", null).limit(200);
  let reopened = 0;
  for (const p of sent ?? []) {
    try {
      const t = await client.getTransfer(p.asaas_transfer_id!);
      if (t.status === "CANCELLED" || t.status === "FAILED") {
        await db.rpc("reopen_partner_payout", { p_payout: p.id, p_reason: t.failReason ?? (t.status === "CANCELLED" ? "Transferência cancelada no Asaas" : "Transferência falhou no Asaas") });
        await db.from("audit_logs").insert({ action: "billing", entity: "partner_payouts", entity_id: p.id, summary: `Repasse de R$ ${p.amount} ${t.status === "CANCELLED" ? "cancelado" : "falhou"} no Asaas: comissões voltaram a pendentes` });
        reopened++;
      }
    } catch { /* tenta de novo na próxima execução */ }
  }
  return reopened;
}
