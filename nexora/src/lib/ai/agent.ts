/**
 * Loop de tool use (Messages API) do NEXORA AI.
 * O cliente Anthropic é injetado para permitir testes sem rede.
 */
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, contextMessage } from "./prompt";
import { TOOL_DEFINITIONS, executeTool, type ToolContext } from "./tools";

export const MAX_TOOL_ROUNDS = 6;
export const DEFAULT_MODEL = "claude-sonnet-5-5";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type AgentResult = {
  text: string;
  toolsUsed: string[];
  toolCalls: number;
  inputTokens: number;
  outputTokens: number;
  model: string;
  stopReason: string | null;
};

type MessagesClient = Pick<Anthropic, "beta">;

export async function runAgent(opts: {
  client: MessagesClient;
  model: string;
  orgName: string;
  history: ChatTurn[];
  question: string;
  toolCtx: ToolContext;
  today: string;
}): Promise<AgentResult> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    { role: "user", content: contextMessage(opts.orgName, opts.today) },
    { role: "assistant", content: "Entendido. Vou consultar apenas os dados dessa empresa." },
    ...opts.history.map((m) => ({ role: m.role, content: m.content }) as Anthropic.Beta.BetaMessageParam),
    { role: "user", content: opts.question },
  ];

  const toolsUsed = new Set<string>();
  let toolCalls = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let model = opts.model;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const response = await opts.client.beta.messages.create({
      model: opts.model,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      output_config: { effort: "low" },
      // Na última rodada não oferecemos ferramentas: força uma resposta final.
      tools: round < MAX_TOOL_ROUNDS ? TOOL_DEFINITIONS : undefined,
      messages,
    });
    inputTokens += response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0);
    outputTokens += response.usage.output_tokens;
    model = response.model;

    if (response.stop_reason === "refusal") {
      return { text: "Não posso ajudar com esse pedido. Posso responder perguntas sobre vendas, financeiro, estoque e clientes da sua empresa.", toolsUsed: [...toolsUsed], toolCalls, inputTokens, outputTokens, model, stopReason: "refusal" };
    }

    const toolUses = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    if (response.stop_reason !== "tool_use" || toolUses.length === 0) {
      const text = response.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      return {
        text: text || (response.stop_reason === "max_tokens" ? "A resposta ficou longa demais. Tente uma pergunta mais específica." : "Não consegui formular uma resposta. Tente reformular a pergunta."),
        toolsUsed: [...toolsUsed], toolCalls, inputTokens, outputTokens, model, stopReason: response.stop_reason,
      };
    }

    messages.push({ role: "assistant", content: response.content as Anthropic.Beta.BetaContentBlockParam[] });
    const results = await Promise.all(
      toolUses.map(async (tu) => {
        toolCalls += 1;
        const outcome = await executeTool(tu.name, tu.input, opts.toolCtx);
        if (outcome.ok) toolsUsed.add(tu.name);
        return {
          type: "tool_result" as const,
          tool_use_id: tu.id,
          is_error: !outcome.ok,
          content: outcome.ok ? JSON.stringify(outcome.data).slice(0, 60000) : outcome.error,
        };
      }),
    );
    // Todos os resultados numa única mensagem do usuário
    messages.push({ role: "user", content: results });
  }

  return { text: "Não consegui concluir a análise. Tente uma pergunta mais direta.", toolsUsed: [...toolsUsed], toolCalls, inputTokens, outputTokens, model, stopReason: null };
}
