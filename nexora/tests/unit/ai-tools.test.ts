import { describe, expect, it } from "vitest";
import { TOOLS, TOOL_NAMES, TOOL_DEFINITIONS, executeTool } from "@/lib/ai/tools";
import { periodSchema } from "@/lib/ai/dates";
import { checkLimit, monthlyUsage } from "@/lib/ai/usage";
import { mockDb, filteredByOrg } from "./ai-mock-db";

const ORG = "11111111-1111-1111-1111-111111111111";

describe("NEXORA AI — ferramentas", () => {
  it("expõe somente a allowlist de leitura", () => {
    expect(TOOL_NAMES.sort()).toEqual([
      "clientes_inadimplentes", "contas_a_pagar", "despesas_por_categoria", "estoque_baixo",
      "faturamento_periodo", "pedidos_atrasados", "produtos_mais_vendidos", "resumo_funil",
    ]);
    for (const d of TOOL_DEFINITIONS) expect(d.input_schema).toMatchObject({ type: "object", additionalProperties: false });
  });

  it("recusa ferramentas desconhecidas (ex.: SQL arbitrário, exclusões)", async () => {
    const { db, calls } = mockDb();
    for (const name of ["executar_sql", "delete_customer", "criar_cobranca", "__proto__", "constructor"]) {
      const r = await executeTool(name, { sql: "drop table customers" }, { db, orgId: ORG });
      expect(r.ok).toBe(false);
    }
    expect(calls).toHaveLength(0);
  });

  it("recusa execução sem organização", async () => {
    const { db } = mockDb();
    expect((await executeTool("estoque_baixo", {}, { db, orgId: "" })).ok).toBe(false);
  });

  it.each([
    ["faturamento_periodo", { de: "2025-01-01", ate: "2026-06-01" }],
    ["faturamento_periodo", { de: "2026-05-01", ate: "2026-04-01" }],
    ["faturamento_periodo", { de: "01/05/2026" }],
    ["produtos_mais_vendidos", { limite: 500 }],
    ["clientes_inadimplentes", { limite: 0 }],
    ["contas_a_pagar", { dias: 365 }],
    ["estoque_baixo", { limite: 10, extra: "x" }],
    ["resumo_funil", { qualquer: 1 }],
  ])("valida entrada de %s: %j", async (name, input) => {
    const { db, calls } = mockDb();
    const r = await executeTool(name, input, { db, orgId: ORG });
    expect(r.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("período padrão é o mês corrente e respeita o limite de 366 dias", () => {
    const p = periodSchema.parse({});
    expect(p.de.endsWith("-01")).toBe(true);
    expect(periodSchema.safeParse({ de: "2025-01-01", ate: "2026-01-02" }).success).toBe(true);
    expect(periodSchema.safeParse({ de: "2025-01-01", ate: "2026-01-03" }).success).toBe(false);
  });

  it.each(TOOL_NAMES)("%s sempre filtra pela organização ativa", async (name) => {
    const { db, calls } = mockDb();
    const r = await executeTool(name, {}, { db, orgId: ORG });
    expect(r.ok).toBe(true);
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(filteredByOrg(c, ORG)).toBe(true);
    // nenhuma operação de escrita
    for (const c of calls) for (const [op] of c.ops) expect(["insert", "update", "upsert", "delete"]).not.toContain(op);
  });

  it("agrupa inadimplentes por cliente", async () => {
    const { db } = mockDb({
      financial_entries: [
        { amount: 100, due_on: "2026-01-10", customer_id: "a", customers: { name: "Alfa", phone: null, email: "a@a.com" } },
        { amount: 50, due_on: "2026-01-05", customer_id: "a", customers: { name: "Alfa", phone: null, email: "a@a.com" } },
        { amount: 300, due_on: "2026-02-01", customer_id: "b", customers: { name: "Beta", phone: "11", email: null } },
      ],
    });
    const r = await executeTool("clientes_inadimplentes", { limite: 5 }, { db, orgId: ORG });
    expect(r.ok && r.data).toMatchObject({ total_vencido: 450, total_clientes: 2, clientes: [{ cliente: "Beta", total: 300 }, { cliente: "Alfa", total: 150, titulos: 2, vencimento_mais_antigo: "2026-01-05" }] });
  });

  it("calcula variação de despesas e trata base zero", async () => {
    const { db } = mockDb({ "rpc:expense_by_category": [{ category: "Aluguel", amount: 1200, prev_amount: 1000 }, { category: "Marketing", amount: 300, prev_amount: 0 }] });
    const r = await TOOLS.despesas_por_categoria.run({ de: "2026-02-01", ate: "2026-02-28" } as never, { db, orgId: ORG });
    expect(r).toMatchObject({ categorias: [{ categoria: "Marketing", variacao: 300, variacao_percentual: null }, { categoria: "Aluguel", variacao: 200, variacao_percentual: 20 }] });
  });

  it("falhas de consulta viram erro controlado (não lança)", async () => {
    const db = { from() { throw new Error("boom"); }, rpc() { throw new Error("boom"); } };
    const r = await executeTool("estoque_baixo", {}, { db, orgId: ORG });
    expect(r).toEqual({ ok: false, error: "Falha ao consultar os dados." });
  });
});

describe("NEXORA AI — limites por plano", () => {
  it("bloqueia ao atingir o limite mensal", () => {
    expect(checkLimit(49, 50).allowed).toBe(true);
    expect(checkLimit(50, 50)).toMatchObject({ allowed: false });
    expect(checkLimit(0, 0).allowed).toBe(false);
  });

  it("conta uso do mês filtrando pela organização", async () => {
    const { db, calls } = mockDb({ ai_usage: [{}, {}, {}] });
    expect(await monthlyUsage(db, ORG, new Date("2026-11-20T10:00:00Z"))).toBe(3);
    expect(filteredByOrg(calls[0], ORG)).toBe(true);
    expect(calls[0].ops).toContainEqual(["gte", ["created_at", "2026-11-01T00:00:00.000Z"]]);
  });
});
