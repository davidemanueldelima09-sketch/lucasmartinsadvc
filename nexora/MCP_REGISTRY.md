# MCP_REGISTRY — NEXORA

| Servidor | Onde | Estado nesta sessão | Permissões |
|---|---|---|---|
| GitHub | conector da sessão cloud | **conectado** (escopo: este repositório) | leitura/escrita no repo; PRs só com pedido explícito |
| Figma | conector da sessão cloud | conectado (não usado) | — |
| Claude Docs | conector da sessão cloud | conectado (não usado) | — |
| Tavily (busca web) | conector | **requer autorização** no claude.ai | — |
| Supabase | `.mcp.json` (`@supabase/mcp-server-supabase@0.21.0`, Apache-2.0) | configurado, não ativo (precisa `SUPABASE_ACCESS_TOKEN` e project ref) | `--read-only`, escopo de 1 projeto |
| Playwright | `.mcp.json` (`@playwright/mcp@0.0.86`, Apache-2.0) | configurado | navegador local headless |
| Context7 | `.mcp.json` (`@upstash/context7-mcp@4.9.1`, MIT) | configurado | só leitura de documentação pública |
| GitHub (remoto oficial) | `.mcp.json` (`https://api.githubcopilot.com/mcp/`) | configurado | token `GITHUB_PAT` com escopo mínimo |
| Supabase / Vercel / Context7 (registro claude.ai) | diretório de conectores | não instalados | — |

Detalhes, riscos e uso: `docs/MCP_INTEGRATIONS.md`. Nenhum token está versionado; `.mcp.json` só referencia variáveis de ambiente.
