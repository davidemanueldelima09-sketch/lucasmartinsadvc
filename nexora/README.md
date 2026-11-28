# NEXORA — Business Management Platform

Uma plataforma. Todos os negócios. Gestão inteligente.
SaaS B2B multi-tenant: CRM, vendas, financeiro, estoque, compras, produção, serviços, pessoas, marketing, relatórios, NEXORA AI e cobrança recorrente via Asaas.

## Requisitos
Node 20.9+ (testado em 22) · Docker (Supabase local) · `psql` (testes de banco).

## Rodando localmente
```bash
cd nexora
npm install
npm run db:start                 # sobe Supabase local (Postgres, Auth, REST, Storage)
npm run db:reset                 # aplica supabase/migrations
cp .env.example .env.local       # preencha com os valores impressos por `npx supabase status`
npm run dev                      # http://localhost:3000
```
Subdomínios em dev: `http://<slug>.localhost:3000` (com `NEXT_PUBLIC_ROOT_DOMAIN=localhost:3000`).
Superadmin: inclua seu e-mail em `NEXORA_SUPERADMIN_EMAILS` e faça login.

## Qualidade e testes
```bash
npm run typecheck
npm run lint
npm test             # Vitest (unitários/integração com mocks)
npm run test:db      # testes SQL de isolamento multi-tenant e regras (rollback)
npm run test:e2e     # Playwright (requer app rodando)
npm run build
```

## Deploy (Vercel + Supabase)
1. Criar projeto Supabase de produção; `npx supabase link --project-ref <ref>` e `npx supabase db push`. Habilitar PITR.
2. Supabase Auth: Site URL = `https://<dominio>`; redirect `https://<dominio>/auth/callback` e `https://*.<dominio>/**`; SMTP próprio.
3. Vercel: importar o repositório com **Root Directory = `nexora`**; configurar todas as variáveis de `.env.example` em *Environment Variables* (nunca no repositório).
4. Domínio: adicionar `<dominio>` e `*.<dominio>`; DNS wildcard `*.<dominio>` (CNAME/A conforme a Vercel); `NEXT_PUBLIC_ROOT_DOMAIN=<dominio>`; SSL automático.
5. Asaas: seguir o checklist de homologação em `INTEGRATIONS.md` (sandbox primeiro).
6. Definir `CRON_SECRET` (≥16 caracteres): o `vercel.json` agenda `/api/cron/expire-subscriptions` diariamente.
7. **Publicação em produção requer aprovação humana.**

## Documentação
`CLAUDE.md` (regras para o Claude) · `ARCHITECTURE.md` · `DATABASE.md` · `SECURITY.md` · `INTEGRATIONS.md` · `DECISIONS.md` · `PROJECT_STATUS.md` · `ROADMAP.md` · `CHANGELOG.md` · `SKILLS_REGISTRY.md` · `MCP_REGISTRY.md` · `docs/MCP_INTEGRATIONS.md`
