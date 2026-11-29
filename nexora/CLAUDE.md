# NEXORA — instruções permanentes para o Claude

**NEXORA** é um SaaS B2B multi-tenant de gestão empresarial (CRM, vendas, financeiro, estoque, compras, produção, serviços, pessoas, marketing, relatórios, IA) com cobrança via Asaas. Código em `nexora/` (o resto do repositório é outro projeto — não mexer).

## Início de sessão (obrigatório)
1. Ler este arquivo e `PROJECT_STATUS.md`.
2. Consultar `PROJECT_MEMORY.md`; `DECISIONS.md` só quando a decisão for relevante.
3. Verificar o estado real: `git log --oneline -10`, `npx tsc --noEmit`.
4. Retomar tarefas inacabadas listadas em `PROJECT_STATUS.md`.

## Fim de sessão
Atualizar `PROJECT_STATUS.md` (progresso, testes, pendências), registrar decisões em `DECISIONS.md`, problemas resolvidos em `PROJECT_MEMORY.md`, mudanças em `CHANGELOG.md`. **Nunca** gravar segredos nesses arquivos.

## Stack
Next.js 16 (App Router, `src/proxy.ts` no lugar de middleware) · React 19 · TypeScript strict · Tailwind 4 (tokens em `src/app/globals.css`) · componentes próprios estilo shadcn em `src/components/ui` · Supabase (Postgres 17, Auth, RLS) · Zod 4 · React Hook Form · Recharts · Vitest · Playwright · Anthropic SDK · Asaas API v3.
> Next 16 tem breaking changes: leia `node_modules/next/dist/docs/` antes de usar APIs novas.

## Comandos
```bash
npm run db:start      # Supabase local (Docker)
npm run db:reset      # aplica migrations do zero (apaga dados locais)
npm run dev           # http://localhost:3000
npm run typecheck && npm run lint && npm test   # qualidade
npm run test:db       # testes SQL de RLS/regras (rollback)
npm run test:e2e      # Playwright
npm run db:types      # regenera src/lib/supabase/database.types.ts
```

## Mapa da arquitetura
- `supabase/migrations/` — schema, RLS, RPCs, dados de referência (fonte da verdade da segurança).
- `src/lib/auth/context.ts` — `requireOrg()`, `requirePermission()`, `requireModule()`; org ativa por subdomínio → cookie → último uso.
- `src/lib/resources/` — motor CRUD genérico (registry → lista/form/validação Zod/ações).
- `src/lib/actions/*` — server actions de domínio; `src/app/app/**` — painel; `src/app/admin/**` — superadmin; `src/app/(site)` — site.
- `src/lib/integrations/asaas/` + `src/app/api/webhooks/asaas` — cobrança. `src/lib/ai/` + `src/app/api/ai/chat` — NEXORA AI.

## Regras de segurança (inegociáveis)
- Toda tabela nova de tenant: `organization_id`, FK composta `(organization_id, id)`, RLS via `has_permission`, teste em `supabase/tests/`.
- `organization_id` vem SEMPRE do contexto do servidor, nunca do formulário.
- `createAdminClient()` (service_role) só em webhook, superadmin (após `requireSuperadmin`), rate limit, gravação de uso de IA e formulário público.
- Validar todo input com Zod no servidor. Sem SQL arbitrário na IA. Nunca simular cobrança. Nunca commitar `.env*` reais.

## Regras de desenvolvimento
- Português (pt-BR) na UI; identidade (decisão do dono, 29/11/2026): **azul bebê** (superfícies, barra lateral, faixas do site — tokens `sky-*`, `--sidebar`), **branco** e **rosa-choque #FF168D** (destaques/ações); texto azul-marinho `#0F2942` (`navy`/`--foreground`); IA em azul `#2F8FD0`; amarelo #FFE500 só para alertas. Sem preto estrutural e sem roxo.
- Reutilizar `src/components/ui/*` e tokens; estados de loading/vazio/erro em toda tela.
- Mudanças pequenas e coerentes; rodar typecheck + lint + testes antes de commit.
- Skills do projeto em `.claude/skills/nexora-*` — use a skill da área antes de trabalhar nela.

## Documentação
`ARCHITECTURE.md` · `DATABASE.md` · `SECURITY.md` · `INTEGRATIONS.md` · `DECISIONS.md` · `PROJECT_MEMORY.md` · `PROJECT_STATUS.md` · `ROADMAP.md` · `CHANGELOG.md` · `SKILLS_REGISTRY.md` · `MCP_REGISTRY.md` · `docs/MCP_INTEGRATIONS.md`
