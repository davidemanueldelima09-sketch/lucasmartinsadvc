import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { exportSchema, pageParams } from "@/components/reports/params";
import { buildPdf, buildXlsx } from "@/components/reports/export";
import { exportTable } from "@/components/reports/data";
import { monthsBetween } from "@/components/reports/table";
import { mockDb, filteredByOrg } from "./ai-mock-db";

const ORG = "22222222-2222-2222-2222-222222222222";
const table = {
  title: "Vendas do período",
  columns: [{ key: "pedido", label: "Pedido" }, { key: "data", label: "Emissão", format: "date" as const }, { key: "total", label: "Total", format: "money" as const }],
  rows: [{ pedido: "PED-00001", data: "2026-11-02", total: 1234.5 }, { pedido: "PED-00002", data: "2026-11-03", total: 99.9 }],
  totals: { pedido: "Total", total: 1334.4 },
};

describe("Relatórios — parâmetros", () => {
  it("aceita parâmetros válidos e aplica padrões", () => {
    const r = exportSchema.parse({ type: "vendas", format: "xlsx" });
    expect(r.from <= r.to).toBe(true);
  });
  it.each([
    [{ type: "usuarios", format: "xlsx" }],
    [{ type: "vendas", format: "csv" }],
    [{ type: "vendas", format: "pdf", from: "2026-13-40x" }],
    [{ type: "vendas", format: "pdf", from: "2026-05-01", to: "2026-01-01" }],
    [{ type: "vendas", format: "pdf", from: "2024-01-01", to: "2026-01-01" }],
  ])("rejeita %j", (input) => {
    expect(exportSchema.safeParse(input).success).toBe(false);
  });
  it("página cai no padrão com período inválido e aba desconhecida", () => {
    const p = pageParams({ tab: "hack", from: "2020-01-01", to: "2026-01-01" });
    expect(p).toMatchObject({ tab: "vendas", invalid: true });
  });
  it("gera a lista de meses do período", () => {
    expect(monthsBetween("2025-11-15", "2026-02-01")).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
  });
});

describe("Relatórios — exportação", () => {
  it("XLSX gera arquivo válido com cabeçalho NEXORA e dados", async () => {
    const buf = await buildXlsx(table, { orgName: "Café Aurora", from: "2026-11-01", to: "2026-11-28" });
    expect(buf.byteLength).toBeGreaterThan(1000);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as never);
    const ws = wb.worksheets[0];
    expect(ws.getCell("A1").value).toBe("NEXORA");
    expect(String(ws.getCell("A3").value)).toContain("Café Aurora");
    expect(ws.getCell("A7").value).toBe("PED-00001");
    expect(ws.getCell("C7").value).toBe(1234.5);
  });

  it("PDF gera documento não vazio", () => {
    const buf = buildPdf(table, { orgName: "Café Aurora", from: "2026-11-01", to: "2026-11-28" });
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.byteLength).toBeGreaterThan(1000);
  });

  it.each(["vendas", "produtos", "clientes", "financeiro", "dre", "estoque"] as const)("consulta de %s filtra pela organização", async (type) => {
    const { db, calls } = mockDb();
    const t = await exportTable(db, ORG, type, { from: "2026-06-01", to: "2026-11-28" });
    expect(t.columns.length).toBeGreaterThan(0);
    for (const c of calls) expect(filteredByOrg(c, ORG)).toBe(true);
  });
});
