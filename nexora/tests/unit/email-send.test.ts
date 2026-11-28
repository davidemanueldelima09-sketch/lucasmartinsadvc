import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const ENV = { ...process.env };

describe("sendEmail", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
  });

  it("não envia nem finge sucesso quando não está configurado", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { sendEmail } = await import("@/lib/email");
    const res = await sendEmail({ to: "a@b.com", subject: "x", html: "<p>x</p>", text: "x" });
    expect(res).toEqual({ sent: false, reason: "not_configured" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("recusa destinatário inválido", async () => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "NEXORA <no@nexora.test>";
    vi.stubGlobal("fetch", vi.fn());
    const { sendEmail } = await import("@/lib/email");
    expect(await sendEmail({ to: "não é email", subject: "x", html: "x", text: "x" })).toEqual({ sent: false, reason: "invalid" });
  });

  it("envia pela Resend com autenticação e retorna o id", async () => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "NEXORA <no@nexora.test>";
    const fetchSpy = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "em_123" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);
    const { sendEmail } = await import("@/lib/email");
    const res = await sendEmail({ to: "a@b.com", subject: "Olá", html: "<p>x</p>", text: "x", replyTo: "c@d.com" });
    expect(res).toEqual({ sent: true, id: "em_123" });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer re_test");
    expect(JSON.parse(init.body)).toMatchObject({ to: ["a@b.com"], reply_to: "c@d.com", subject: "Olá" });
  });

  it("erro da API vira api_error sem lançar exceção", async () => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "NEXORA <no@nexora.test>";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 422 })));
    const { sendEmail } = await import("@/lib/email");
    expect(await sendEmail({ to: "a@b.com", subject: "x", html: "x", text: "x" })).toEqual({ sent: false, reason: "api_error" });
  });

  it("falha de rede vira network_error sem lançar exceção", async () => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "NEXORA <no@nexora.test>";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNRESET")));
    const { sendEmail } = await import("@/lib/email");
    expect(await sendEmail({ to: "a@b.com", subject: "x", html: "x", text: "x" })).toEqual({ sent: false, reason: "network_error" });
  });
});
