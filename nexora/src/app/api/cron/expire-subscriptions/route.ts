import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Job diário (Vercel Cron): encerra assinaturas canceladas ao fim do período
 * e expira avaliações vencidas há mais de 3 dias sem assinatura no Asaas.
 * Protegido por CRON_SECRET (a Vercel envia "Authorization: Bearer <CRON_SECRET>").
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret ?? ""}`;
  const ok = Boolean(secret && secret.length >= 16) && header.length === expected.length && timingSafeEqual(Buffer.from(header), Buffer.from(expected));
  if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("expire_subscriptions");
  if (error) return NextResponse.json({ error: "failed" }, { status: 500 });
  await admin.from("audit_logs").insert({ action: "billing", entity: "subscriptions", summary: `Cron de expiração: ${data ?? 0} assinatura(s) atualizada(s)` });
  return NextResponse.json({ updated: data ?? 0 });
}
