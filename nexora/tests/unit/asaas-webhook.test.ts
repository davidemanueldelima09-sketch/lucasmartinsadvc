import { describe, expect, it, vi } from "vitest";
import { handleAsaasWebhook, tokenMatches, type EventStore } from "@/lib/integrations/asaas/webhook";
import type { BillingRepository } from "@/lib/integrations/asaas/processor";
import { AsaasClient, AsaasError } from "@/lib/integrations/asaas/client";

const TOKEN = "test-webhook-token-0123456789abcdef";
const ORG = "11111111-1111-4111-8111-111111111111";

function memoryStore() {
  const events = new Map<string, { status: string; attempts: number; error?: string }>();
  const store: EventStore = {
    async insert(evt) {
      if (events.has(evt.id)) return false;
      events.set(evt.id, { status: "received", attempts: 0 });
      return true;
    },
    async markProcessing(id) { const e = events.get(id)!; e.status = "processing"; e.attempts++; },
    async mark(id, status, error) { const e = events.get(id)!; e.status = status; e.error = error; },
  };
  return { store, events };
}

function repoMock(): BillingRepository & { updates: unknown[] } {
  const updates: unknown[] = [];
  return {
    updates,
    findSubscriptionByAsaasId: vi.fn(async () => ({ id: "s1", organization_id: ORG, cycle: "monthly" as const, status: "trialing", current_period_end: null })),
    findLiveSubscriptionByOrg: vi.fn(async () => null),
    getTransactionStatus: vi.fn(async () => null),
    upsertTransaction: vi.fn(async () => ({ id: "tx1" })),
    upsertInvoice: vi.fn(async () => {}),
    updateSubscription: vi.fn(async (_id, patch) => { updates.push(patch); }),
    notify: vi.fn(async () => {}),
    audit: vi.fn(async () => {}),
  };
}

const body = (id = "evt_1") => JSON.stringify({ id, event: "PAYMENT_RECEIVED", payment: { id: "pay_1", value: 129, status: "RECEIVED", billingType: "PIX", subscription: "sub_1" } });

describe("webhook Asaas", () => {
  it("rejeita token inválido com 401 sem persistir", async () => {
    const { store, events } = memoryStore();
    const out = await handleAsaasWebhook({ token: "errado", expectedToken: TOKEN, rawBody: body(), store, repo: repoMock() });
    expect(out.http).toBe(401);
    expect(events.size).toBe(0);
  });

  it("rejeita ausência de token e token configurado curto demais", () => {
    expect(tokenMatches(null, TOKEN)).toBe(false);
    expect(tokenMatches("abc", "abc")).toBe(false);
    expect(tokenMatches(TOKEN, TOKEN)).toBe(true);
  });

  it("rejeita payload inválido com 400", async () => {
    const { store } = memoryStore();
    expect((await handleAsaasWebhook({ token: TOKEN, expectedToken: TOKEN, rawBody: "{not json", store, repo: repoMock() })).http).toBe(400);
    expect((await handleAsaasWebhook({ token: TOKEN, expectedToken: TOKEN, rawBody: JSON.stringify({ event: "PAYMENT_RECEIVED" }), store, repo: repoMock() })).http).toBe(400);
  });

  it("persiste e processa evento válido", async () => {
    const { store, events } = memoryStore();
    const repo = repoMock();
    const out = await handleAsaasWebhook({ token: TOKEN, expectedToken: TOKEN, rawBody: body(), store, repo });
    expect(out.http).toBe(200);
    expect(events.get("evt_1")?.status).toBe("processed");
    expect(repo.updates).toContainEqual(expect.objectContaining({ status: "active" }));
  });

  it("webhook duplicado retorna 200 e não reprocessa", async () => {
    const { store } = memoryStore();
    const repo = repoMock();
    await handleAsaasWebhook({ token: TOKEN, expectedToken: TOKEN, rawBody: body("evt_dup"), store, repo });
    const out = await handleAsaasWebhook({ token: TOKEN, expectedToken: TOKEN, rawBody: body("evt_dup"), store, repo });
    expect(out.body).toMatchObject({ duplicate: true });
    expect(repo.upsertTransaction).toHaveBeenCalledTimes(1);
  });

  it("falha no processamento marca failed e ainda responde 200", async () => {
    const { store, events } = memoryStore();
    const repo = repoMock();
    repo.findSubscriptionByAsaasId = vi.fn(async () => { throw new Error("db offline"); });
    const out = await handleAsaasWebhook({ token: TOKEN, expectedToken: TOKEN, rawBody: body("evt_f"), store, repo });
    expect(out.http).toBe(200);
    expect(events.get("evt_f")).toMatchObject({ status: "failed", error: "db offline", attempts: 1 });
  });
});

describe("cliente Asaas", () => {
  it("falha de conexão: tenta novamente e lança AsaasError", async () => {
    const fetchImpl = vi.fn(async () => { throw new TypeError("fetch failed"); });
    const c = new AsaasClient({ apiKey: "$aact_test_key", env: "sandbox", retries: 2, fetchImpl: fetchImpl as unknown as typeof fetch, sleep: async () => {} });
    await expect(c.getPayment("pay_1")).rejects.toMatchObject({ name: "AsaasError", code: "network" });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("erro 5xx é repetido e recupera", async () => {
    let n = 0;
    const fetchImpl = vi.fn(async () => (++n < 2 ? new Response("{}", { status: 503 }) : new Response(JSON.stringify({ id: "pay_1" }), { status: 200 })));
    const c = new AsaasClient({ apiKey: "$aact_test_key", env: "sandbox", fetchImpl: fetchImpl as unknown as typeof fetch, sleep: async () => {} });
    await expect(c.getPayment("pay_1")).resolves.toEqual({ id: "pay_1" });
  });

  it("transferência PIX nunca é repetida (evita pagar o parceiro em dobro)", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 503 }));
    const c = new AsaasClient({ apiKey: "$aact_test_key", env: "sandbox", retries: 3, fetchImpl: fetchImpl as unknown as typeof fetch, sleep: async () => {} });
    await expect(c.createPixTransfer({ value: 10, pixAddressKey: "a@b.co", pixAddressKeyType: "EMAIL", description: "t" })).rejects.toBeInstanceOf(AsaasError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api-sandbox.asaas.com/v3/transfers");
    expect(JSON.parse(String(init.body))).toMatchObject({ value: 10, pixAddressKeyType: "EMAIL" });
  });

  it("erro 4xx não é repetido e traz a descrição da API", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ errors: [{ code: "invalid_cpfCnpj", description: "CPF/CNPJ inválido" }] }), { status: 400 }));
    const c = new AsaasClient({ apiKey: "$aact_test_key", env: "sandbox", fetchImpl: fetchImpl as unknown as typeof fetch, sleep: async () => {} });
    const err = await c.createOrUpdateCustomer({ name: "X", cpfCnpj: "1", externalReference: ORG }).catch((e) => e);
    expect(err).toBeInstanceOf(AsaasError);
    expect(err.message).toBe("CPF/CNPJ inválido");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("envia access_token e usa URL do sandbox", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const c = new AsaasClient({ apiKey: "$aact_test_key", env: "sandbox", fetchImpl: fetchImpl as unknown as typeof fetch });
    await c.cancelSubscription("sub_1");
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api-sandbox.asaas.com/v3/subscriptions/sub_1");
    expect(init.method).toBe("DELETE");
    expect((init.headers as Record<string, string>).access_token).toBe("$aact_test_key");
  });
});
