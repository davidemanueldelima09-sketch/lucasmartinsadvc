/**
 * Ferramentas do NEXORA AI — SOMENTE LEITURA, lista fechada (allowlist).
 * Cada consulta usa o cliente Supabase do usuário (RLS aplicada) e SEMPRE
 * filtra organization_id = organização ativa. Nada de SQL gerado pelo modelo.
 */
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { addDays, periodSchema, periodSchemaWith, todayISO } from "./dates";

// Interface mínima do cliente (facilita mocks nos testes)
export type DbClient = { from: (table: string) => any; rpc: (fn: string, args: Record<string, unknown>) => any };
export type ToolContext = { db: DbClient; orgId: string };

const limit = (max: number, def: number) => z.number().int().min(1).max(max).default(def);
const n = (v: unknown) => Number(v ?? 0);
const round2 = (v: number) => Math.round(v * 100) / 100;

const periodProps = {
  de: { type: "string", description: "Data inicial AAAA-MM-DD (padrão: início do mês atual)" },
  ate: { type: "string", description: "Data final AAAA-MM-DD (padrão: hoje). Período máximo de 366 dias." },
} as const;

type ToolImpl = {
  definition: Anthropic.Beta.BetaTool;
  schema: z.ZodTypeAny;
  run: (input: never, ctx: ToolContext) => Promise<unknown>;
};

function def(name: string, description: string, properties: Record<string, unknown> = {}): Anthropic.Beta.BetaTool {
  return { name, description, input_schema: { type: "object", properties, additionalProperties: false } };
}

export const TOOLS: Record<string, ToolImpl> = {
  faturamento_periodo: {
    definition: def(
      "faturamento_periodo",
      "Faturamento (receitas liquidadas), despesas pagas, resultado e vendas (pedidos confirmados) da empresa em um período.",
      periodProps,
    ),
    schema: periodSchema,
    async run(input: z.infer<typeof periodSchema>, { db, orgId }) {
      const [entries, orders] = await Promise.all([
        db.from("financial_entries").select("type, amount").eq("organization_id", orgId).eq("status", "paid").gte("paid_on", input.de).lte("paid_on", input.ate).limit(10000),
        db.from("orders").select("total").eq("organization_id", orgId).in("status", ["confirmed", "fulfilled"]).gte("issued_on", input.de).lte("issued_on", input.ate).limit(10000),
      ]);
      const e = (entries.data ?? []) as { type: string; amount: number }[];
      const receitas = round2(e.filter((x) => x.type === "income").reduce((s, x) => s + n(x.amount), 0));
      const despesas = round2(e.filter((x) => x.type === "expense").reduce((s, x) => s + n(x.amount), 0));
      const o = (orders.data ?? []) as { total: number }[];
      const vendas = round2(o.reduce((s, x) => s + n(x.total), 0));
      return {
        periodo: input,
        receitas_liquidadas: receitas,
        despesas_pagas: despesas,
        resultado: round2(receitas - despesas),
        vendas_confirmadas: vendas,
        quantidade_pedidos: o.length,
        ticket_medio: o.length ? round2(vendas / o.length) : 0,
      };
    },
  },

  clientes_inadimplentes: {
    definition: def("clientes_inadimplentes", "Clientes com contas a receber vencidas e não pagas, agrupados por cliente e ordenados pelo valor devido.", {
      limite: { type: "integer", description: "Máximo de clientes (1-50, padrão 10)" },
    }),
    schema: z.object({ limite: limit(50, 10) }).strict(),
    async run(input: { limite: number }, { db, orgId }) {
      const { data } = await db
        .from("financial_entries")
        .select("amount, due_on, customer_id, customers(name, phone, email)")
        .eq("organization_id", orgId)
        .eq("type", "income")
        .eq("status", "pending")
        .lt("due_on", todayISO())
        .order("due_on", { ascending: true })
        .limit(2000);
      const groups = new Map<string, { cliente: string; contato: string | null; total: number; titulos: number; vencimento_mais_antigo: string }>();
      for (const r of (data ?? []) as { amount: number; due_on: string; customer_id: string | null; customers: { name: string; phone: string | null; email: string | null } | null }[]) {
        const key = r.customer_id ?? "sem-cliente";
        const g = groups.get(key) ?? { cliente: r.customers?.name ?? "Sem cliente vinculado", contato: r.customers?.phone ?? r.customers?.email ?? null, total: 0, titulos: 0, vencimento_mais_antigo: r.due_on };
        g.total = round2(g.total + n(r.amount));
        g.titulos += 1;
        if (r.due_on < g.vencimento_mais_antigo) g.vencimento_mais_antigo = r.due_on;
        groups.set(key, g);
      }
      const list = [...groups.values()].sort((a, b) => b.total - a.total);
      return { total_vencido: round2(list.reduce((s, g) => s + g.total, 0)), clientes: list.slice(0, input.limite), total_clientes: list.length };
    },
  },

  produtos_mais_vendidos: {
    definition: def("produtos_mais_vendidos", "Ranking de produtos por receita em pedidos confirmados no período, com quantidade e margem.", {
      ...periodProps,
      limite: { type: "integer", description: "Máximo de produtos (1-20, padrão 5)" },
    }),
    schema: periodSchemaWith({ limite: limit(20, 5) }),
    async run(input: { limite: number; de: string; ate: string }, { db, orgId }) {
      const { data } = await db.rpc("top_products", { p_org: orgId, p_from: input.de, p_to: input.ate, p_limit: input.limite });
      return {
        periodo: { de: input.de, ate: input.ate },
        produtos: ((data ?? []) as { name: string; quantity: number; revenue: number; margin: number }[]).map((p) => ({
          produto: p.name, quantidade: n(p.quantity), receita: round2(n(p.revenue)), margem: round2(n(p.margin)),
        })),
      };
    },
  },

  despesas_por_categoria: {
    definition: def("despesas_por_categoria", "Despesas pagas por categoria no período, comparadas ao período anterior de mesma duração (variação absoluta e percentual).", periodProps),
    schema: periodSchema,
    async run(input: { de: string; ate: string }, { db, orgId }) {
      const { data } = await db.rpc("expense_by_category", { p_org: orgId, p_from: input.de, p_to: input.ate });
      const rows = ((data ?? []) as { category: string; amount: number; prev_amount: number }[]).map((r) => {
        const atual = round2(n(r.amount));
        const anterior = round2(n(r.prev_amount));
        return { categoria: r.category, atual, anterior, variacao: round2(atual - anterior), variacao_percentual: anterior ? round2(((atual - anterior) / anterior) * 100) : null };
      });
      return { periodo: input, categorias: rows.sort((a, b) => b.variacao - a.variacao) };
    },
  },

  pedidos_atrasados: {
    definition: def("pedidos_atrasados", "Pedidos de venda confirmados com vencimento passado e ainda não entregues, e ordens de serviço com agendamento vencido.", {
      limite: { type: "integer", description: "Máximo por lista (1-50, padrão 10)" },
    }),
    schema: z.object({ limite: limit(50, 10) }).strict(),
    async run(input: { limite: number }, { db, orgId }) {
      const [orders, sos] = await Promise.all([
        db.from("orders").select("number, due_on, total, customers(name)").eq("organization_id", orgId).eq("status", "confirmed").lt("due_on", todayISO()).order("due_on", { ascending: true }).limit(input.limite),
        db.from("service_orders").select("number, title, status, scheduled_at, customers(name)").eq("organization_id", orgId).in("status", ["open", "scheduled", "in_progress"]).lt("scheduled_at", new Date().toISOString()).order("scheduled_at", { ascending: true }).limit(input.limite),
      ]);
      return {
        pedidos: ((orders.data ?? []) as { number: number; due_on: string; total: number; customers: { name: string } | null }[]).map((o) => ({ pedido: `PED-${String(o.number).padStart(5, "0")}`, cliente: o.customers?.name ?? null, vencimento: o.due_on, total: n(o.total) })),
        ordens_servico: ((sos.data ?? []) as { number: number; title: string; status: string; scheduled_at: string; customers: { name: string } | null }[]).map((s) => ({ os: `OS-${String(s.number).padStart(5, "0")}`, titulo: s.title, cliente: s.customers?.name ?? null, agendada_para: s.scheduled_at, status: s.status })),
      };
    },
  },

  estoque_baixo: {
    definition: def("estoque_baixo", "Produtos com saldo de estoque igual ou abaixo do mínimo configurado.", {
      limite: { type: "integer", description: "Máximo de produtos (1-50, padrão 20)" },
    }),
    schema: z.object({ limite: limit(50, 20) }).strict(),
    async run(input: { limite: number }, { db, orgId }) {
      const { data } = await db.from("product_stock").select("name, sku, unit, quantity, min_stock").eq("organization_id", orgId).eq("is_low", true).order("quantity", { ascending: true }).limit(input.limite);
      return { produtos: ((data ?? []) as { name: string; sku: string | null; unit: string; quantity: number; min_stock: number }[]).map((p) => ({ produto: p.name, sku: p.sku, saldo: n(p.quantity), minimo: n(p.min_stock), unidade: p.unit })) };
    },
  },

  resumo_funil: {
    definition: def("resumo_funil", "Resumo do funil comercial: quantidade e valor das oportunidades por etapa."),
    schema: z.object({}).strict(),
    async run(_input: Record<string, never>, { db, orgId }) {
      const { data } = await db.from("opportunities").select("value, pipeline_stages(name, position, kind, probability)").eq("organization_id", orgId).limit(5000);
      const stages = new Map<string, { etapa: string; tipo: string; posicao: number; probabilidade: number; quantidade: number; valor: number }>();
      for (const o of (data ?? []) as { value: number; pipeline_stages: { name: string; position: number; kind: string; probability: number } | null }[]) {
        const s = o.pipeline_stages;
        if (!s) continue;
        const g = stages.get(s.name) ?? { etapa: s.name, tipo: s.kind, posicao: s.position, probabilidade: s.probability, quantidade: 0, valor: 0 };
        g.quantidade += 1;
        g.valor = round2(g.valor + n(o.value));
        stages.set(s.name, g);
      }
      const list = [...stages.values()].sort((a, b) => a.posicao - b.posicao);
      const abertas = list.filter((s) => s.tipo === "open");
      return {
        etapas: list,
        valor_em_aberto: round2(abertas.reduce((s, x) => s + x.valor, 0)),
        valor_ponderado: round2(abertas.reduce((s, x) => s + (x.valor * x.probabilidade) / 100, 0)),
      };
    },
  },

  contas_a_pagar: {
    definition: def("contas_a_pagar", "Despesas em aberto já vencidas e a vencer nos próximos N dias.", {
      dias: { type: "integer", description: "Horizonte em dias (1-90, padrão 30)" },
    }),
    schema: z.object({ dias: z.number().int().min(1).max(90).default(30) }).strict(),
    async run(input: { dias: number }, { db, orgId }) {
      const today = todayISO();
      const { data } = await db
        .from("financial_entries")
        .select("description, amount, due_on, suppliers(name)")
        .eq("organization_id", orgId)
        .eq("type", "expense")
        .eq("status", "pending")
        .lte("due_on", addDays(today, input.dias))
        .order("due_on", { ascending: true })
        .limit(200);
      const rows = ((data ?? []) as { description: string; amount: number; due_on: string; suppliers: { name: string } | null }[]).map((r) => ({
        descricao: r.description, fornecedor: r.suppliers?.name ?? null, valor: n(r.amount), vencimento: r.due_on, vencida: r.due_on < today,
      }));
      return {
        horizonte_dias: input.dias,
        total_vencido: round2(rows.filter((r) => r.vencida).reduce((s, r) => s + r.valor, 0)),
        total_a_vencer: round2(rows.filter((r) => !r.vencida).reduce((s, r) => s + r.valor, 0)),
        contas: rows.slice(0, 50),
      };
    },
  },
};

export const TOOL_NAMES = Object.keys(TOOLS);
export const TOOL_DEFINITIONS: Anthropic.Beta.BetaTool[] = TOOL_NAMES.map((k) => TOOLS[k].definition);

export { TOOL_LABELS } from "./labels";

export type ToolOutcome = { ok: true; data: unknown } | { ok: false; error: string };

/** Executa uma ferramenta da allowlist com validação de entrada. Nunca lança. */
export async function executeTool(name: string, rawInput: unknown, ctx: ToolContext): Promise<ToolOutcome> {
  if (!Object.prototype.hasOwnProperty.call(TOOLS, name)) return { ok: false, error: `Ferramenta não permitida: ${name}` };
  if (!ctx.orgId) return { ok: false, error: "Organização não identificada" };
  const tool = TOOLS[name];
  const parsed = tool.schema.safeParse(rawInput ?? {});
  if (!parsed.success) return { ok: false, error: `Parâmetros inválidos: ${parsed.error.issues.map((i) => i.message).join("; ")}` };
  try {
    return { ok: true, data: await tool.run(parsed.data as never, ctx) };
  } catch {
    return { ok: false, error: "Falha ao consultar os dados." };
  }
}
