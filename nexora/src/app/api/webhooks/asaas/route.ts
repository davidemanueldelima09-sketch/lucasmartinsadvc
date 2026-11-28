import { NextResponse, type NextRequest } from "next/server";
import { handleAsaasWebhook } from "@/lib/integrations/asaas/webhook";
import { supabaseEventStore } from "@/lib/integrations/asaas/store";
import { supabaseBillingRepository } from "@/lib/integrations/asaas/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 256 * 1024;

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  try {
    const out = await handleAsaasWebhook({
      token: request.headers.get("asaas-access-token"),
      expectedToken: process.env.ASAAS_WEBHOOK_TOKEN,
      rawBody: raw,
      store: supabaseEventStore(),
      repo: supabaseBillingRepository(),
    });
    return NextResponse.json(out.body, { status: out.http });
  } catch (e) {
    // Falha ao PERSISTIR: 500 para o Asaas reenviar o evento.
    console.error("[asaas-webhook] persist failure", (e as Error).message);
    return NextResponse.json({ error: "persist_failed" }, { status: 500 });
  }
}
