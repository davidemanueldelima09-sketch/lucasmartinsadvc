import { describe, expect, it } from "vitest";
import { isValidSlug, slugFromName } from "@/lib/utils/slug";

describe("slugFromName (endereço gerado pelo nome no cadastro)", () => {
  it("gera a partir do nome, sem acentos", () => {
    expect(slugFromName("Padaria São João")).toBe("padaria-sao-joao");
  });
  it("sempre devolve um endereço válido", () => {
    for (const n of ["AB", "", "!!!", "Nexora", "app", "x".repeat(80), "Café & Cia — Ltda."]) {
      expect(isValidSlug(slugFromName(n))).toBe(true);
    }
  });
  it("aplica sufixo dentro do limite de 40 caracteres", () => {
    const s = slugFromName("Empresa com um nome realmente muito comprido demais", "a1b2");
    expect(s.endsWith("-a1b2")).toBe(true);
    expect(s.length).toBeLessThanOrEqual(40);
    expect(isValidSlug(s)).toBe(true);
  });
});
