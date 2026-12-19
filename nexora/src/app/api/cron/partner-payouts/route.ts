import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { runPartnerPayouts } from "@/lib/billing/partner-payouts";

export const maxDuration = 60;

/** Job mensal (dia 10): repasse PIX das comissões de parceiros. Desligado por padrão. */
export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await runPartnerPayouts());
}
