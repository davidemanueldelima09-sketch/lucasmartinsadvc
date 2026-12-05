import { describe, expect, it } from "vitest";
import { toWhatsappNumber, whatsappUrl } from "@/components/business/whatsapp-link";
import { parsePlanIntent, planIntentQuery, readPlanIntentCookie } from "@/lib/plan-intent";
import { buildCsp } from "@/lib/csp";

describe("WhatsApp", () => {
  it("normaliza celulares e fixos brasileiros", () => {
    expect(toWhatsappNumber("(11) 98765-4321")).toBe("5511987654321");
    expect(toWhatsappNumber("+55 21 3333-4444")).toBe("552133334444");
    expect(toWhatsappNumber("011 98765-4321")).toBe("5511987654321");
  });
  it("recusa números implausíveis", () => {
    expect(toWhatsappNumber("123")).toBeNull();
    expect(toWhatsappNumber("(11) 88765-4321")).toBeNull();
    expect(toWhatsappNumber(null)).toBeNull();
  });
  it("codifica a mensagem", () => {
    expect(whatsappUrl("11987654321", "Olá & tudo?")).toBe("https://wa.me/5511987654321?text=Ol%C3%A1%20%26%20tudo%3F");
  });
});

describe("Plano escolhido no site", () => {
  it("aceita aliases pt-BR e valida o código", () => {
    expect(parsePlanIntent("pro", "anual")).toEqual({ plan: "pro", cycle: "yearly" });
    expect(parsePlanIntent("PRO", undefined)).toEqual({ plan: "pro", cycle: "monthly" });
    expect(parsePlanIntent("pro;drop", "mensal")).toBeNull();
  });
  it("lê o cookie de forma defensiva", () => {
    expect(readPlanIntentCookie("business:yearly")).toEqual({ plan: "business", cycle: "yearly" });
    expect(readPlanIntentCookie("<script>")).toBeNull();
    expect(readPlanIntentCookie(undefined)).toBeNull();
  });
  it("leva a escolha pela URL do link de confirmação", () => {
    expect(planIntentQuery({ plan: "business", cycle: "yearly" })).toBe("?plano=business&ciclo=anual");
    expect(planIntentQuery({ plan: "start", cycle: "monthly" }, true)).toBe("?plano=start&ciclo=mensal&assinar=1");
    expect(planIntentQuery(null)).toBe("");
    const back = new URLSearchParams(planIntentQuery({ plan: "pro", cycle: "yearly" }));
    expect(parsePlanIntent(back.get("plano"), back.get("ciclo"))).toEqual({ plan: "pro", cycle: "yearly" });
  });
});

describe("CSP", () => {
  it("usa nonce e strict-dynamic, sem unsafe-eval em produção", () => {
    const csp = buildCsp("abc", false);
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
  });
  it("libera unsafe-eval apenas em desenvolvimento", () => {
    expect(buildCsp("abc", true)).toContain("'unsafe-eval'");
    expect(buildCsp("abc", true)).not.toContain("upgrade-insecure-requests");
  });
});
