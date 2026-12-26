/** Os 10 agentes da empresa de agentes da NEXORA (turnos no horário de Fortaleza). */
export type Rule = { days: "daily" | number[]; monthday?: number; h: number; m: number };
export type AgentMeta = { id: string; emoji: string; short: string; role: string; color: number; rule: Rule };

export const AGENTS: AgentMeta[] = [
  { id: "ceo", emoji: "🧭", short: "Diretor", role: "Lê os números e distribui as tarefas", color: 0xc9a24a, rule: { days: "daily", h: 7, m: 47 } },
  { id: "mkt", emoji: "📣", short: "Marketing", role: "Feed, stories e Reels", color: 0xe0735a, rule: { days: [1], h: 8, m: 23 } },
  { id: "eng", emoji: "🛠️", short: "Engenharia", role: "Implementa, testa e publica", color: 0x4f8fe0, rule: { days: "daily", h: 1, m: 17 } },
  { id: "qa", emoji: "🧪", short: "Qualidade", role: "Testes, produção e alertas", color: 0x3bb0b8, rule: { days: "daily", h: 4, m: 41 } },
  { id: "cs", emoji: "🤝", short: "Sucesso", role: "Contatos, testes e pagamentos", color: 0xd77aa6, rule: { days: "daily", h: 9, m: 13 } },
  { id: "sales", emoji: "💼", short: "Vendas", role: "Prospecção e mensagens prontas", color: 0xe39a3b, rule: { days: [2, 4], h: 15, m: 37 } },
  { id: "fin", emoji: "💰", short: "Financeiro", role: "MRR, cobranças e repasses", color: 0x5aa64a, rule: { days: [1], h: 17, m: 29 } },
  { id: "seo", emoji: "✍️", short: "Conteúdo", role: "Dicas de gestão e artigos", color: 0x8d74d9, rule: { days: [3], h: 15, m: 7 } },
  { id: "ux", emoji: "🎨", short: "Design", role: "Usa o sistema como cliente", color: 0xc15bd1, rule: { days: [4], h: 2, m: 37 } },
  { id: "legal", emoji: "⚖️", short: "Jurídico", role: "Termos, privacidade e riscos", color: 0x8a97a8, rule: { days: "daily", monthday: 1, h: 16, m: 19 } },
];

export const AGENT_BY_ID = new Map(AGENTS.map((a) => [a.id, a]));
