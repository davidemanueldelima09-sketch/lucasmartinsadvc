# SKILLS_REGISTRY — NEXORA

Pesquisa feita em 2026-11-28 no catálogo de plugins do claude.ai (Anthropic Directory), no registro MCP e nas skills do ambiente. Ambiente desta sessão: **Claude Code na nuvem** — plugins do diretório **não foram instalados** aqui; as skills embutidas abaixo foram usadas.

## Skills usadas nesta sessão (embutidas no ambiente)
| Skill | Origem | Uso no projeto |
|---|---|---|
| `dataviz` | Anthropic (embutida) | Paleta de gráficos validada com `validate_palette.js` (rosa/roxo, claro e escuro) |
| `claude-api` | Anthropic (embutida) | Integração Anthropic SDK do NEXORA AI (tool use, modelos) |
| `code-review`, `security-review`, `simplify` | Anthropic (embutidas) | Disponíveis para revisão de diffs (ver `nexora-code-review`) |
| `artifact-design`, `run`, `init` | Anthropic (embutidas) | Disponíveis; não necessárias até agora |

## Skills próprias do projeto (`.claude/skills/`)
`nexora-architecture`, `nexora-design-system`, `nexora-frontend`, `nexora-backend`, `nexora-database`, `nexora-multitenancy`, `nexora-security`, `nexora-asaas`, `nexora-ai`, `nexora-testing`, `nexora-performance`, `nexora-code-review`, `nexora-token-optimization`. Autor: equipe NEXORA. Versionadas no repositório.

## Plugins avaliados (Anthropic Directory) — não instalados nesta sessão (ambiente cloud)
| Plugin | Autor / tier | Repositório de origem | Recomendação |
|---|---|---|---|
| frontend-design | Anthropic | anthropics/claude-plugins-official `plugins/frontend-design` | **Instalar** (revisão visual) |
| code-review | Anthropic | anthropics/claude-plugins-official `plugins/code-review` | **Instalar** (PRs) |
| typescript-lsp | Anthropic | anthropics/claude-plugins-official `plugins/typescript-lsp` | **Instalar** |
| playwright | Microsoft (partner) | anthropics/claude-plugins-official `external_plugins/playwright` | **Instalar** (verificação de telas) |
| context7 | Upstash (partner) | anthropics/claude-plugins-official `external_plugins/context7` | **Instalar** (docs atualizadas) |
| supabase | Supabase (partner) | supabase-community/supabase-plugin | **Instalar** com MCP em modo leitura |
| Vercel | Vercel (partner) | vercel/vercel-plugin | Instalar na fase de deploy (traz hooks de sessão — revisar antes) |
| Design | Anthropic | anthropics/knowledge-work-plugins `design` | Opcional (acessibilidade/design critique; conecta vários MCPs — habilitar só o Figma) |
| Code Review (16urls), claude-code-review-council | comunidade | sem repositório upstream verificado / hooks PreToolUse | **Não instalar** (redundante com oficiais; código não auditado) |
Não encontrados no catálogo pesquisado: "Superpowers", "Feature Dev", "Security Guidance", "CLAUDE.md Management", "Chrome DevTools" — verificar no marketplace local antes de instalar.

### Instalação sugerida (Claude Code local)
```text
/plugin marketplace add anthropics/claude-plugins-official
/plugin install frontend-design@claude-plugins-official
/plugin install code-review@claude-plugins-official
/plugin install typescript-lsp@claude-plugins-official
/plugin install playwright@claude-plugins-official
/plugin install context7@claude-plugins-official
```
Supabase e Vercel: instalar pelo Anthropic Directory no claude.ai (repos de parceiros acima). Licenças: verificar no repositório de cada plugin antes de instalar (não informadas pelo catálogo).

## Critérios aplicados
Origem identificada, autor/tier, preferência por oficiais/partner, sem hooks privilegiados não auditados, sem redundância, permissões mínimas. Instruções de skills nunca substituem `SECURITY.md`.
