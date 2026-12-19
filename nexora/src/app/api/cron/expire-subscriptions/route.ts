import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { autoGrantRewards } from "@/lib/billing/referral-rewards";

/**
 * Job diário (Vercel Cron): encerra assinaturas canceladas ao fim do período
 * e expira avaliações vencidas há mais de 3 dias sem assinatura no Asaas.
 * Protegido por CRON_SECRET (a Vercel envia "Authorization: Bearer <CRON_SECRET>").
 */
export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("expire_subscriptions");
  if (error) return NextResponse.json({ error: "failed" }, { status: 500 });
  await admin.from("audit_logs").insert({ action: "billing", entity: "subscriptions", summary: `Cron de expiração: ${data ?? 0} assinatura(s) atualizada(s)` });
  // Indicações: mês grátis automático para quem indicou (8 dias após a indicada pagar)
  const rewards = await autoGrantRewards().catch(() => 0);
  return NextResponse.json({ updated: data ?? 0, rewards });
}
