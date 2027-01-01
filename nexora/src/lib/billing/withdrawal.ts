import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export const WITHDRAWAL_DAYS = 7;

/**
 * Direito de arrependimento (CDC art. 49): até 7 dias após o PRIMEIRO pagamento da empresa.
 * Retorna a cobrança elegível ou null. Usa service role (leitura de cobrança da própria org).
 */
export async function withdrawalEligibility(orgId: string) {
  const db = createAdminClient();
  const { data: txs } = await db.from("payment_transactions").select("id, asaas_payment_id, status, value, paid_at")
    .eq("organization_id", orgId).not("paid_at", "is", null).order("paid_at", { ascending: true }).limit(2);
  const first = txs?.[0];
  if (!first || !first.paid_at || !["received", "confirmed"].includes(first.status)) return null;
  const deadline = new Date(new Date(first.paid_at).getTime() + WITHDRAWAL_DAYS * 86400000);
  if (deadline.getTime() < Date.now()) return null;
  return { ...first, deadline: deadline.toISOString() };
}

