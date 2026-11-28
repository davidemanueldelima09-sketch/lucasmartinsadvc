import { expect, test } from "@playwright/test";

test("webhook Asaas rejeita token inválido", async ({ request }) => {
  const res = await request.post("/api/webhooks/asaas", {
    headers: { "asaas-access-token": "token-invalido" },
    data: { id: "evt_x", event: "PAYMENT_RECEIVED", payment: { id: "pay_x" } },
  });
  expect(res.status()).toBe(401);
});

test("API de IA exige autenticação", async ({ request }) => {
  const res = await request.post("/api/ai/chat", { data: { message: "Quanto faturei?" } });
  expect([401, 403, 503]).toContain(res.status());
});

test("exportação de relatório exige autenticação", async ({ request }) => {
  const res = await request.get("/api/reports/vendas?format=xlsx");
  expect([401, 403]).toContain(res.status());
});
