import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Validação automática de saques do Asaas ("Mecanismos de segurança" → validação via webhook).
 * O Asaas pergunta, a cada transferência pela API, se ela é legítima. Aprovamos SOMENTE
 * repasses de comissão criados pelo próprio NEXORA (uma vez cada); todo o resto é recusado —
 * assim, mesmo que a chave da API vaze, ninguém consegue sacar o saldo.
 */
export async function POST(request: NextRequest) {
  const token = process.env.ASAAS_TRANSFER_VALIDATION_TOKEN ?? "";
  const got = request.headers.get("asaas-access-token") ?? "";
  if (token.length < 16 || got.length !== token.length || !timingSafeEqual(Buffer.from(got), Buffer.from(token))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const type = String(body?.type ?? "").toUpperCase();
  const op = (body?.transfer ?? (type ? body?.[type.toLowerCase()] : undefined) ?? {}) as Record<string, unknown>;
  const bank = (op.bankAccount ?? {}) as Record<string, unknown>;
  const transferId = typeof op.id === "string" ? op.id : null;
  const value = Number(op.value);
  const pixKey = String(op.pixAddressKey ?? bank.pixAddressKey ?? "");

  let approved = false;
  let reason = "Operação não reconhecida pelo NEXORA";
  if (type === "TRANSFER" && Number.isFinite(value) && value > 0) {
    const { data, error } = await createAdminClient().rpc("validate_partner_transfer", { p_transfer_id: transferId ?? "", p_value: value, p_pix_key: pixKey });
    approved = !error && data === true;
    if (!approved) reason = "Transferência não corresponde a nenhum repasse pendente";
  }

  await createAdminClient().from("audit_logs").insert({
    action: "billing", entity: "asaas_transfer_validation", entity_id: transferId,
    summary: `Validação de saque Asaas (${type || "?"}, R$ ${Number.isFinite(value) ? value.toFixed(2) : "?"}): ${approved ? "APROVADA" : `RECUSADA — ${reason}`}`,
  });
  return NextResponse.json(approved ? { status: "APPROVED" } : { status: "REFUSED", refuseReason: reason });
}
