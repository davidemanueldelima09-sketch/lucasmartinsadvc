import { describe, expect, it } from "vitest";
import { canQuickCreateCustomer, quickCustomerSchema } from "@/lib/customers/quick-create";

describe("cadastro rápido de cliente", () => {
  it("libera para quem lança vendas sem ter o CRM (ex.: padarias)", () => {
    expect(canQuickCreateCustomer(new Set(["sales.write", "crm.read"]), new Set(["sales"]))).toBe(true);
  });
  it("libera em Serviços e no CRM", () => {
    expect(canQuickCreateCustomer(new Set(["services.write"]), new Set(["services"]))).toBe(true);
    expect(canQuickCreateCustomer(new Set(["crm.write"]), new Set(["crm"]))).toBe(true);
  });
  it("bloqueia leitor e módulo inativo", () => {
    expect(canQuickCreateCustomer(new Set(["sales.read", "crm.read"]), new Set(["sales", "crm"]))).toBe(false);
    expect(canQuickCreateCustomer(new Set(["sales.write"]), new Set(["finance"]))).toBe(false);
  });
  it("valida o nome e deixa o telefone opcional", () => {
    expect(quickCustomerSchema.safeParse({ name: " Consumidor final ", phone: "" }).data).toEqual({ name: "Consumidor final", phone: undefined, kind: "person" });
    expect(quickCustomerSchema.safeParse({ name: "A" }).success).toBe(false);
    expect(quickCustomerSchema.safeParse({ name: "x".repeat(161) }).success).toBe(false);
  });
});
