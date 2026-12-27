import { describe, expect, it } from "vitest";
import { canQuickCreateProduct, quickProductSchema } from "@/lib/products/quick-create";

describe("cadastro rápido de produto", () => {
  it("exige permissão de escrita no catálogo", () => {
    expect(canQuickCreateProduct(new Set(["catalog.write"]))).toBe(true);
    expect(canQuickCreateProduct(new Set(["catalog.read", "sales.write"]))).toBe(false);
  });
  it("aceita preço no formato brasileiro e usa preço de venda por padrão", () => {
    expect(quickProductSchema.parse({ name: " Bolo de cenoura ", amount: "R$ 1.234,50" })).toEqual({ name: "Bolo de cenoura", amount: 1234.5, field: "price" });
    expect(quickProductSchema.parse({ name: "Farinha", amount: "0", field: "cost" })).toEqual({ name: "Farinha", amount: 0, field: "cost" });
  });
  it("recusa nome curto e valor vazio, inválido ou negativo", () => {
    expect(quickProductSchema.safeParse({ name: "A", amount: "10" }).success).toBe(false);
    for (const amount of ["", "abc", "-1"]) expect(quickProductSchema.safeParse({ name: "Bolo", amount }).success).toBe(false);
  });
});
