import { describe, expect, it, beforeEach } from "vitest";
import { processAsaasEvent, addCycle, mapPaymentStatus, ProcessingError, type BillingRepository, type LocalSubscription, type TxStatus } from "@/lib/integrations/asaas/processor";
import type { AsaasWebhookEvent } from "@/lib/integrations/asaas/events";

const ORG = "11111111-1111-4111-8111-111111111111";
const NOW = new Date("2026-11-28T12:00:00Z");

function memoryRepo(sub: LocalSubscription) {
  const state = {
    sub: { ...sub } as LocalSubscription & Record<string, unknown>,
    txs: new Map<string, { id: string; status: TxStatus; [k: string]: unknown }>(),
    invoices: [] as Record<string, unknown>[],
    notes: [] as { title: string; kind: string }[],
    audits: [] as string[],
  };
  const repo: BillingRepository = {
    async findSubscriptionByAsaasId(id) { return id === "sub_1" ? state.sub : null; },
    async findLiveSubscriptionByOrg(org) { return org === ORG ? state.sub : null; },
    async getTransactionStatus(id) { return state.txs.get(id)?.status ?? null; },
    async upsertTransaction(tx) {
      const prev = state.txs.get(tx.asaas_payment_id);
      const row = { ...tx, id: prev?.id ?? `tx_${state.txs.size + 1}` };
      state.txs.set(tx.asaas_payment_id, row);
      return { id: row.id };
    },
    async upsertInvoice(inv) { state.invoices.push(inv); },
    async updateSubscription(_id, patch) { Object.assign(state.sub, patch); },
    async notify(_o, n) { state.notes.push(n); },
    async audit(_o, s) { state.audits.push(s); },
  };
  return { repo, state };
}

const pay = (event: string, payment: Partial<AsaasWebhookEvent["payment"]> & { id: string }, evtId = `evt_${Math.random()}`): AsaasWebhookEvent => ({
  id: evtId,
  event,
  payment: { value: 289, status: "PENDING", billingType: "PIX", subscription: "sub_1", dueDate: "2026-11-28", ...payment } as AsaasWebhookEvent["payment"],
});

describe("processador de eventos Asaas", () => {
  let ctx: ReturnType<typeof memoryRepo>;
  beforeEach(() => {
    ctx = memoryRepo({ id: "local-sub", organization_id: ORG, cycle: "monthly", status: "trialing", current_period_end: "2026-12-10T00:00:00Z" });
  });

  it("pagamento aprovado (cartão CONFIRMED) ativa assinatura e gera fatura paga", async () => {
    const r = await processAsaasEvent(pay("PAYMENT_CONFIRMED", { id: "pay_1", status: "CONFIRMED", billingType: "CREDIT_CARD" }), ctx.repo, NOW);
    expect(r.detail).toBe("pagamento confirmado");
    expect(ctx.state.sub.status).toBe("active");
    expect(ctx.state.sub.current_period_end).toBe("2026-12-28T12:00:00.000Z");
    expect(ctx.state.invoices.at(-1)?.status).toBe("paid");
    expect(ctx.state.notes.at(-1)?.kind).toBe("success");
  });

  it("PIX recebido ativa assinatura", async () => {
    await processAsaasEvent(pay("PAYMENT_RECEIVED", { id: "pay_pix", status: "RECEIVED", billingType: "PIX", paymentDate: "2026-11-28" }), ctx.repo, NOW);
    expect(ctx.state.sub.status).toBe("active");
    expect(ctx.state.txs.get("pay_pix")?.status).toBe("received");
  });

  it("cobrança criada (pendente) NÃO ativa a assinatura", async () => {
    await processAsaasEvent(pay("PAYMENT_CREATED", { id: "pay_2" }), ctx.repo, NOW);
    expect(ctx.state.sub.status).toBe("trialing");
    expect(ctx.state.invoices.at(-1)?.status).toBe("open");
  });

  it("pagamento recusado não ativa e notifica", async () => {
    await processAsaasEvent(pay("PAYMENT_CREDIT_CARD_CAPTURE_REFUSED", { id: "pay_3", status: "PENDING", billingType: "CREDIT_CARD" }), ctx.repo, NOW);
    expect(ctx.state.sub.status).toBe("trialing");
    expect(ctx.state.txs.get("pay_3")?.status).toBe("failed");
    expect(ctx.state.notes.at(-1)?.title).toBe("Pagamento recusado");
  });

  it("renovação: segundo pagamento estende a partir do fim do período vigente", async () => {
    await processAsaasEvent(pay("PAYMENT_RECEIVED", { id: "pay_a", status: "RECEIVED" }), ctx.repo, NOW);
    const firstEnd = ctx.state.sub.current_period_end as string;
    await processAsaasEvent(pay("PAYMENT_RECEIVED", { id: "pay_b", status: "RECEIVED" }), ctx.repo, new Date("2026-12-20T12:00:00Z"));
    expect(ctx.state.sub.current_period_start).toBe(firstEnd);
    expect(ctx.state.sub.current_period_end).toBe(addCycle(firstEnd, "monthly"));
  });

  it("CONFIRMED seguido de RECEIVED da mesma cobrança não estende duas vezes", async () => {
    await processAsaasEvent(pay("PAYMENT_CONFIRMED", { id: "pay_c", status: "CONFIRMED" }), ctx.repo, NOW);
    const end = ctx.state.sub.current_period_end;
    const r = await processAsaasEvent(pay("PAYMENT_RECEIVED", { id: "pay_c", status: "RECEIVED" }), ctx.repo, NOW);
    expect(r.detail).toBe("pagamento já registrado");
    expect(ctx.state.sub.current_period_end).toBe(end);
  });

  it("atraso coloca a assinatura em past_due", async () => {
    ctx.state.sub.status = "active";
    await processAsaasEvent(pay("PAYMENT_OVERDUE", { id: "pay_d", status: "OVERDUE" }), ctx.repo, NOW);
    expect(ctx.state.sub.status).toBe("past_due");
    expect(ctx.state.notes.at(-1)?.title).toBe("Pagamento em atraso");
  });

  it("evento OVERDUE atrasado não desfaz pagamento já confirmado", async () => {
    await processAsaasEvent(pay("PAYMENT_RECEIVED", { id: "pay_e", status: "RECEIVED" }), ctx.repo, NOW);
    const r = await processAsaasEvent(pay("PAYMENT_OVERDUE", { id: "pay_e", status: "OVERDUE" }), ctx.repo, NOW);
    expect(r.status).toBe("ignored");
    expect(ctx.state.sub.status).toBe("active");
  });

  it("reembolso marca transação e fatura como estornadas", async () => {
    await processAsaasEvent(pay("PAYMENT_RECEIVED", { id: "pay_f", status: "RECEIVED" }), ctx.repo, NOW);
    await processAsaasEvent(pay("PAYMENT_REFUNDED", { id: "pay_f", status: "REFUNDED" }), ctx.repo, NOW);
    expect(ctx.state.txs.get("pay_f")?.status).toBe("refunded");
    expect(ctx.state.invoices.at(-1)?.status).toBe("refunded");
  });

  it("cancelamento da assinatura no gateway cancela localmente", async () => {
    ctx.state.sub.status = "active";
    await processAsaasEvent({ id: "evt_x", event: "SUBSCRIPTION_DELETED", subscription: { id: "sub_1" } }, ctx.repo, NOW);
    expect(ctx.state.sub.status).toBe("canceled");
    expect(ctx.state.sub.canceled_at).toBe(NOW.toISOString());
  });

  it("evento desconhecido é ignorado", async () => {
    const r = await processAsaasEvent({ id: "evt_y", event: "ACCOUNT_STATUS_UPDATED" }, ctx.repo, NOW);
    expect(r.status).toBe("ignored");
  });

  it("cobrança sem assinatura correspondente falha para reprocessamento", async () => {
    await expect(processAsaasEvent(pay("PAYMENT_RECEIVED", { id: "pay_z", status: "RECEIVED", subscription: "sub_unknown" }), ctx.repo, NOW)).rejects.toBeInstanceOf(ProcessingError);
  });

  it("mapeia status oficiais do Asaas", () => {
    expect(mapPaymentStatus("RECEIVED_IN_CASH")).toBe("received");
    expect(mapPaymentStatus("CHARGEBACK_REQUESTED")).toBe("chargeback");
    expect(mapPaymentStatus("REFUND_REQUESTED")).toBe("refund_requested");
    expect(mapPaymentStatus("PENDING", true)).toBe("canceled");
  });

  it("ciclo mensal respeita fim de mês e anual soma um ano", () => {
    expect(addCycle("2026-01-31T00:00:00.000Z", "monthly")).toBe("2026-02-28T00:00:00.000Z");
    expect(addCycle("2026-11-28T00:00:00.000Z", "yearly")).toBe("2027-11-28T00:00:00.000Z");
  });
});

describe("cobranças avulsas", () => {
  it("ignora cobrança sem assinatura e sem referência ao NEXORA", async () => {
    const repo = new Proxy({}, { get: () => async () => null }) as unknown as BillingRepository;
    const res = await processAsaasEvent(
      { id: "evt_avulso", event: "PAYMENT_CREATED", payment: { id: "pay_avulso", value: 5, status: "PENDING" } } as AsaasWebhookEvent,
      repo,
      NOW,
    );
    expect(res.status).toBe("ignored");
  });

  it("mantém falha reprocessável para cobrança de assinatura ainda desconhecida", async () => {
    const repo = new Proxy({}, { get: () => async () => null }) as unknown as BillingRepository;
    await expect(
      processAsaasEvent({ id: "evt_sub", event: "PAYMENT_CREATED", payment: { id: "pay_sub", subscription: "sub_x", value: 5, status: "PENDING" } } as AsaasWebhookEvent, repo, NOW),
    ).rejects.toBeInstanceOf(ProcessingError);
  });
});
