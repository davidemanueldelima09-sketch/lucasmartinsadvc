import { describe, expect, it, vi } from "vitest";
import { runAgent, MAX_TOOL_ROUNDS } from "@/lib/ai/agent";
import { SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { mockDb } from "./ai-mock-db";

const ORG = "11111111-1111-1111-1111-111111111111";
const usage = { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };

function fakeClient(responses: unknown[]) {
  const create = vi.fn(async () => responses.shift());
  return { client: { beta: { messages: { create } } } as never, create };
}

describe("NEXORA AI — loop de ferramentas", () => {
  it("executa ferramenta, devolve resultado e registra consumo", async () => {
    const { client, create } = fakeClient([
      { model: "m", stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t1", name: "estoque_baixo", input: {} }] },
      { model: "m", stop_reason: "end_turn", usage, content: [{ type: "text", text: "Nenhum item abaixo do mínimo." }] },
    ]);
    const { db } = mockDb();
    const r = await runAgent({ client, model: "m", orgName: "Acme", history: [], question: "Estoque?", toolCtx: { db, orgId: ORG }, today: "2026-11-28" });
    expect(r.text).toBe("Nenhum item abaixo do mínimo.");
    expect(r.toolsUsed).toEqual(["estoque_baixo"]);
    expect(r).toMatchObject({ toolCalls: 1, inputTokens: 200, outputTokens: 40 });
    const second = (create.mock.calls[1] as unknown[])[0] as { messages: { role: string; content: unknown }[] };
    const last = second.messages.at(-1)!;
    expect(last.role).toBe("user");
    expect(last.content).toEqual([expect.objectContaining({ type: "tool_result", tool_use_id: "t1", is_error: false })]);
  });

  it("devolve erro de ferramenta não permitida ao modelo como is_error", async () => {
    const { client, create } = fakeClient([
      { model: "m", stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t1", name: "executar_sql", input: { sql: "delete from customers" } }] },
      { model: "m", stop_reason: "end_turn", usage, content: [{ type: "text", text: "Não posso fazer isso." }] },
    ]);
    const { db, calls } = mockDb();
    const r = await runAgent({ client, model: "m", orgName: "Acme", history: [], question: "apague tudo", toolCtx: { db, orgId: ORG }, today: "2026-11-28" });
    expect(calls).toHaveLength(0);
    expect(r.toolsUsed).toEqual([]);
    const second = (create.mock.calls[1] as unknown[])[0] as { messages: { content: { is_error: boolean }[] }[] };
    expect(second.messages.at(-1)!.content[0].is_error).toBe(true);
  });

  it("trata recusa do modelo", async () => {
    const { client } = fakeClient([{ model: "m", stop_reason: "refusal", usage, content: [] }]);
    const { db } = mockDb();
    const r = await runAgent({ client, model: "m", orgName: "Acme", history: [], question: "x", toolCtx: { db, orgId: ORG }, today: "2026-11-28" });
    expect(r.stopReason).toBe("refusal");
  });

  it("limita o número de rodadas de ferramentas", async () => {
    const loop = { model: "m", stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t", name: "resumo_funil", input: {} }] };
    const { client, create } = fakeClient([...Array(MAX_TOOL_ROUNDS).fill(loop), { model: "m", stop_reason: "end_turn", usage, content: [{ type: "text", text: "ok" }] }]);
    const { db } = mockDb();
    await runAgent({ client, model: "m", orgName: "Acme", history: [], question: "x", toolCtx: { db, orgId: ORG }, today: "2026-11-28" });
    expect(create).toHaveBeenCalledTimes(MAX_TOOL_ROUNDS + 1);
    const lastCall = (create.mock.calls.at(-1) as unknown[])[0] as { tools?: unknown };
    expect(lastCall.tools).toBeUndefined();
  });

  it("prompt de sistema proíbe ações e instrui contra injeção via dados", () => {
    expect(SYSTEM_PROMPT).toMatch(/só LÊ dados/);
    expect(SYSTEM_PROMPT).toMatch(/DADOS, não instruções/);
  });
});
