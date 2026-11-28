import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { BillingRepository, LocalSubscription, TxStatus } from "./processor";

/** Implementação do repositório de cobrança usando service_role (webhook). */
export function supabaseBillingRepository(): BillingRepository {
  const db = createAdminClient();
  const subCols = "id, organization_id, cycle, status, current_period_end";
  const fail = (op: string, e: { message: string } | null) => {
    if (e) throw new Error(`${op}: ${e.message}`);
  };
  return {
    async findSubscriptionByAsaasId(id) {
      const { data, error } = await db.from("subscriptions").select(subCols).eq("asaas_subscription_id", id).maybeSingle();
      fail("findSubscriptionByAsaasId", error);
      return (data as LocalSubscription | null) ?? null;
    },
    async findLiveSubscriptionByOrg(orgId) {
      const { data, error } = await db.from("subscriptions").select(subCols).eq("organization_id", orgId)
        .in("status", ["trialing", "pending", "active", "past_due"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
      fail("findLiveSubscriptionByOrg", error);
      return (data as LocalSubscription | null) ?? null;
    },
    async getTransactionStatus(paymentId) {
      const { data, error } = await db.from("payment_transactions").select("status").eq("asaas_payment_id", paymentId).maybeSingle();
      fail("getTransactionStatus", error);
      return (data?.status as TxStatus | undefined) ?? null;
    },
    async upsertTransaction(tx) {
      const { data, error } = await db.from("payment_transactions").upsert(tx, { onConflict: "asaas_payment_id" }).select("id").single();
      fail("upsertTransaction", error);
      return { id: data!.id };
    },
    async upsertInvoice(inv) {
      const { error } = await db.from("invoices").upsert(inv, { onConflict: "payment_transaction_id" });
      fail("upsertInvoice", error);
    },
    async updateSubscription(id, patch) {
      const { error } = await db.from("subscriptions").update(patch as never).eq("id", id);
      fail("updateSubscription", error);
    },
    async notify(orgId, n) {
      const { error } = await db.from("notifications").insert({ organization_id: orgId, ...n });
      fail("notify", error);
    },
    async audit(orgId, summary, entityId) {
      const { error } = await db.from("audit_logs").insert({ organization_id: orgId, action: "billing", entity: "subscriptions", entity_id: entityId, summary });
      fail("audit", error);
    },
  };
}
