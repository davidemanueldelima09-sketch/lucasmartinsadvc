/**
 * Repasse PIX de comissões contra o Supabase local (banco real, só o Asaas é simulado).
 * Pula sozinho se o Supabase local não estiver rodando.
 */
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AsaasError } from "@/lib/integrations/asaas/client";

vi.mock("server-only", () => ({}));
const envFile = (() => { try { return readFileSync(".env.local", "utf8"); } catch { return ""; } })();
const read = (k: string) => envFile.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1]?.trim();
const URL = read("NEXT_PUBLIC_SUPABASE_URL") ?? "http://127.0.0.1:54321";
const KEY = read("SUPABASE_SERVICE_ROLE_KEY") ?? "";
// Sem chave (clone limpo, sem .env.local) os testes pulam; o placeholder só evita o erro do createClient.
const db: SupabaseClient = createClient(URL, KEY || "sem-chave-local", { auth: { persistSession: false } });

const transfer = vi.fn();
const getTransfer = vi.fn(async (id: string) => ({ id, value: 0, status: "PENDING" }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => db }));
vi.mock("@/lib/env", () => ({ env: () => ({ PARTNER_PAYOUT_ENABLED: "1", PARTNER_PAYOUT_MAX: 1000 }) }));
vi.mock("@/lib/integrations/asaas", async () => ({ AsaasError, asaas: () => ({ createPixTransfer: transfer, getTransfer }) }));

const { runPartnerPayouts } = await import("@/lib/billing/partner-payouts");

let up = false;
let partnerId = "";
let orgId = "";
let refId = "";
let n = 0;
const OK_ID = `tra_ok_${Date.now()}`; // único por execução

async function paidCommission(value: number, daysAgo: number) {
  const { data: tx } = await db.from("payment_transactions")
    .insert({ organization_id: orgId, asaas_payment_id: `pay_it_${Date.now()}_${n++}`, status: "received", value, raw_status: "RECEIVED", paid_at: new Date().toISOString() })
    .select("id").single();
  const old = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  await db.from("partner_commissions").update({ created_at: old }).eq("payment_transaction_id", tx!.id);
  return tx!.id as string;
}
const commissions = async () => (await db.from("partner_commissions").select("status, amount").eq("partner_user_id", partnerId)).data ?? [];

beforeAll(async () => {
  up = !!KEY && await fetch(`${URL}/auth/v1/health`).then((r) => r.ok).catch(() => false);
  if (!up) return;
  const stamp = Date.now().toString(36);
  const { data: u } = await db.auth.admin.createUser({ email: `parceiro-${stamp}@payout.test`, password: "SenhaForte123", email_confirm: true });
  partnerId = u.user!.id;
  const { data: owner } = await db.auth.admin.createUser({ email: `cliente-${stamp}@payout.test`, password: "SenhaForte123", email_confirm: true });
  await db.from("partners").insert({ user_id: partnerId, name: "Contador Teste", document: "11222333000181", pix_key: "pix@parceiro.test", pix_key_type: "EMAIL", status: "approved", pix_changed_at: new Date(Date.now() - 10 * 86_400_000).toISOString() });
  const { data: code } = await db.from("referral_codes").insert({ code: `it${stamp}`.slice(0, 16), kind: "partner", owner_user_id: partnerId }).select("id").single();
  const { data: org } = await db.from("organizations").insert({ name: "Cliente Indicado", slug: `cli-${stamp}`, created_by: owner.user!.id }).select("id").single();
  orgId = org!.id;
  const { data: ref } = await db.from("referrals").insert({ code_id: code!.id, referred_org_id: orgId }).select("id").single();
  refId = ref!.id;
});

describe.runIf(process.env.CI !== "true")("repasse PIX automático (integração)", () => {
  it("paga 20% das comissões com 30+ dias e ignora as recentes", async ({ skip }) => {
    if (!up) skip();
    await paidCommission(289, 40); // elegível: 57,80
    await paidCommission(649, 5);  // recente: espera
    transfer.mockResolvedValueOnce({ id: OK_ID, value: 57.8, status: "PENDING" });
    const r = await runPartnerPayouts();
    const mine = transfer.mock.calls.at(-1)?.[0];
    expect(r.sent).toBeGreaterThanOrEqual(1);
    expect(mine).toMatchObject({ value: 57.8, pixAddressKey: "pix@parceiro.test", pixAddressKeyType: "EMAIL" });
    const c = await commissions();
    expect(c.filter((x) => x.status === "paid").map((x) => Number(x.amount))).toEqual([57.8]);
    expect(c.filter((x) => x.status === "pending").map((x) => Number(x.amount))).toEqual([129.8]);
    expect(refId).toBeTruthy();
  });

  it("rodar de novo não paga em dobro", async ({ skip }) => {
    if (!up) skip();
    transfer.mockClear();
    await runPartnerPayouts();
    expect(transfer.mock.calls.filter((c) => c[0].pixAddressKey === "pix@parceiro.test")).toHaveLength(0);
  });

  it("Asaas recusa (4xx): comissão volta a pendente para a próxima tentativa", async ({ skip }) => {
    if (!up) skip();
    await paidCommission(289, 35);
    transfer.mockRejectedValueOnce(new AsaasError("Saldo insuficiente", 400, "insufficient_balance"));
    await runPartnerPayouts();
    const { data: p } = await db.from("partner_payouts").select("status, error").eq("partner_user_id", partnerId).order("created_at", { ascending: false }).limit(1).single();
    expect(p).toMatchObject({ status: "failed", error: "Saldo insuficiente" });
    expect((await commissions()).filter((x) => x.status === "pending")).toHaveLength(2);
  });

  it("sem resposta do Asaas: fica para conferência e não tenta pagar de novo", async ({ skip }) => {
    if (!up) skip();
    transfer.mockRejectedValueOnce(new AsaasError("Tempo de resposta do Asaas excedido", null, "timeout", true));
    await runPartnerPayouts();
    const { data: p } = await db.from("partner_payouts").select("status").eq("partner_user_id", partnerId).order("created_at", { ascending: false }).limit(1).single();
    expect(p?.status).toBe("unknown");
    transfer.mockClear();
    await runPartnerPayouts();
    expect(transfer.mock.calls.filter((c) => c[0].pixAddressKey === "pix@parceiro.test")).toHaveLength(0);
    expect((await commissions()).filter((x) => x.status === "processing")).toHaveLength(1);
  });

  it("transferência cancelada no Asaas depois: comissão volta a pendente", async ({ skip }) => {
    if (!up) skip();
    getTransfer.mockImplementation(async (id: string) => ({ id, value: 0, status: id === OK_ID ? "CANCELLED" : "PENDING" }));
    await runPartnerPayouts();
    const { data: p } = await db.from("partner_payouts").select("status, error").eq("asaas_transfer_id", OK_ID).single();
    expect(p).toMatchObject({ status: "failed", error: "Transferência cancelada no Asaas" });
    expect((await commissions()).filter((x) => x.status === "paid")).toHaveLength(0);
  });
});
