---
name: nexora-code-review
description: Checklist de revisão de código específico do NEXORA (segurança multi-tenant, padrões, UI, testes). Use ao revisar diffs/PRs do nexora/, antes de commit ou quando pedirem code review.
---

# Code review NEXORA

Combine com as skills embutidas `code-review` (bugs) e `security-review` (vulnerabilidades) sobre o diff; este checklist cobre o que é específico do projeto.

## Bloqueadores (não aprovar)
- Tabela nova sem RLS, sem `organization_id`, sem FK composta ou sem teste SQL.
- `organization_id` lido de `FormData`/JSON do cliente.
- Update/delete sem `.eq("organization_id", ctx.org.id)`.
- `createAdminClient()` fora dos usos permitidos (ver `nexora-security`).
- Função `SECURITY DEFINER` sem `search_path = ''` ou sem `_require_permission`.
- Input sem Zod no servidor; busca não sanitizada em `.or()`.
- Segredo, token ou `.env` no diff; dado de cartão; cobrança simulada.
- Teste desativado/pulado.

## Padrões do projeto
- Cadastro simples via registry (não duplicar telas CRUD).
- Erros ao usuário via `friendlyDbError`; sucesso/erro via `?ok=`/`?erro=`.
- Next 16: `await params/searchParams/cookies/headers`.
- Sem `Date.now()` no render; sem componentes declarados dentro de componentes.
- RHF com `useWatch`.

## UI
- Tokens/componentes do design system; sem azul; roxo só para IA.
- Estados de loading, vazio e erro; responsivo a 375px; dark mode.
- Textos em pt-BR claros; sem dados inventados.

## Verificação mínima
```bash
npx tsc --noEmit && npm run lint && npm test && npm run test:db
```
Para UI: screenshot Playwright claro/escuro, desktop/mobile.

## Formato do parecer
Lista por severidade (bloqueador, importante, sugestão) com arquivo:linha, cenário de falha e correção proposta.
