import { describe, expect, it } from "vitest";
import { getResource } from "@/lib/resources/registry";
import { newRecordDefaults } from "@/lib/resources/defaults";

const { fields } = getResource("vendas/pedidos")!;
const wh = (n: number) => ({ warehouse_id: Array.from({ length: n }, (_, i) => ({ value: `w${i + 1}`, label: `Depósito ${i + 1}` })) });

describe("valores iniciais do novo pedido", () => {
  it("emissão de hoje e depósito único já selecionado; vencimento fica livre", () => {
    expect(newRecordDefaults(fields, wh(1), "2026-12-24")).toEqual({ issued_on: "2026-12-24", warehouse_id: "w1" });
  });
  it("com vários depósitos (ou nenhum visível), o usuário escolhe", () => {
    expect(newRecordDefaults(fields, wh(2), "2026-12-24")).toEqual({ issued_on: "2026-12-24" });
    expect(newRecordDefaults(fields, {}, "2026-12-24")).toEqual({ issued_on: "2026-12-24" });
  });
  it("não pré-seleciona o cliente, mesmo havendo só um", () => {
    expect(newRecordDefaults(fields, { customer_id: [{ value: "c1", label: "Ana" }] })).not.toHaveProperty("customer_id");
  });
});
