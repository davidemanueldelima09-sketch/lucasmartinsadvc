import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const insert = vi.fn(async () => ({ error: null }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc, from: () => ({ insert }) }) }));
const TOKEN = "tok_validacao_1234567890";
process.env.ASAAS_TRANSFER_VALIDATION_TOKEN = TOKEN;
const { POST } = await import("@/app/api/webhooks/asaas-transfer/route");

const call = (body: unknown, token = TOKEN) =>
  POST(new Request("http://x/api/webhooks/asaas-transfer", { method: "POST", headers: { "asaas-access-token": token, "content-type": "application/json" }, body: JSON.stringify(body) }) as never);

describe("validação de saque do Asaas", () => {
  beforeEach(() => { rpc.mockReset(); insert.mockClear(); });

  it("token errado: 401 e não consulta o banco", async () => {
    const res = await call({ type: "TRANSFER", transfer: { id: "t1", value: 10 } }, "tok_errado_000000000000");
    expect(res.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("repasse do sistema: APPROVED", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    const res = await call({ type: "TRANSFER", transfer: { id: "tra_1", value: 57.8, pixAddressKey: "a@b.co" } });
    expect(await res.json()).toEqual({ status: "APPROVED" });
    expect(rpc).toHaveBeenCalledWith("validate_partner_transfer", { p_transfer_id: "tra_1", p_value: 57.8, p_pix_key: "a@b.co" });
  });

  it("transferência desconhecida: REFUSED", async () => {
    rpc.mockResolvedValueOnce({ data: false, error: null });
    const body = await (await call({ type: "TRANSFER", transfer: { id: "tra_x", value: 5000, pixAddressKey: "ladrao@x.co" } })).json();
    expect(body.status).toBe("REFUSED");
  });

  it("pagamento de conta / QR Code (o sistema nunca faz): REFUSED sem consultar", async () => {
    const body = await (await call({ type: "BILL", bill: { id: "b1", value: 100 } })).json();
    expect(body.status).toBe("REFUSED");
    expect(rpc).not.toHaveBeenCalled();
  });
});
