# PROJECT_STATUS — NEXORA

_Última atualização: 2026-12-01_

## 01/12 — Prospecção no superadmin
- `/admin/prospeccao`: busca empresas por segmento + estado/cidade no OpenStreetMap, com WhatsApp e mensagem pronta, filtros e CSV. Testado: typecheck, lint, 91 unitários, 8/8 banco, 44/44 E2E (com `OVERPASS_URL` falso; a rede deste ambiente bloqueia o Overpass real, então a primeira busca real é em produção).

## 30/11 — Nichos (pendente de publicação)
- Pronto e testado localmente (typecheck, lint, 75 unitários, 6/6 banco, 36/36 E2E): nichos no cadastro, painel por nicho, explicação do painel na compra, páginas `/segmentos/<nicho>`.
- **Para publicar:** 1) aplicar `supabase/migrations/20261130000001_organization_niche.sql` em produção; 2) deploy. O código tolera a coluna ausente, mas o nicho só é gravado depois da migration.

## Último estado funcional
Fluxo verificado no navegador (Playwright) contra Supabase local: cadastro → onboarding (segmento + módulos) → painel → produto → entrada de estoque → cliente → pedido com itens → confirmação (baixa estoque, alerta de reposição, conta a receber) → liquidação → faturamento no painel. Webhook Asaas testado com curl (válido, duplicado, token inválido, payload inválido).

## Concluído
- Banco: 7 migrations (fundação, negócio, billing/IA, segurança/RLS, RPCs, dados de referência, extras de billing). RLS em todas as tabelas; FKs compostas anti-IDOR; auditoria por trigger.
- Auth (login/cadastro/recuperação, rate limit), onboarding por segmento com recomendações, troca de empresa, subdomínios (`proxy.ts`).
- Design system (tokens claro/escuro, componentes UI), shell do app, site institucional (home, funcionalidades, segmentos, planos do DB, sobre, contato funcional, termos, privacidade).
- Módulos: CRM (clientes + ficha com histórico, contatos, oportunidades, funil kanban), Vendas (produtos, serviços, orçamentos → pedido, pedidos com itens/confirmação/entrega/cancelamento, contratos), Financeiro (visão geral, lançamentos com liquidação, contas, categorias, centros de custo, DRE), Estoque (saldos multi-depósito, movimentações, transferências, inventários), Compras (fornecedores, pedidos com recebimento), Produção (fichas técnicas, OP com consumo e custo real), Serviços (OS, agenda), Pessoas (colaboradores, departamentos, metas), Tarefas, Marketing (campanhas), Relatórios com exportação XLSX/PDF.
- Configurações: empresa, módulos, usuários/convites/papéis + matriz de permissões, plano e cobrança, auditoria, perfil.
- Asaas: client, webhook persist-first idempotente, processador, checkout hospedado, upgrade/downgrade/cancelamento, cupons.
- Superadmin: visão geral (MRR/ARR/churn/inadimplência), empresas, usuários, planos, assinaturas, cupons, segmentos, contatos, webhooks (reprocessar), auditoria.
- NEXORA AI: **removida em 29/11/2026** a pedido do dono (custo por uso). Ver INTEGRATIONS.md.
- Documentação, skills do projeto, `.mcp.json`, CI (`.github/workflows/nexora-ci.yml`).

## Testes executados
| Suite | Resultado |
|---|---|
| Banco (`npm run test:db`) — isolamento multi-tenant, RBAC, regras de negócio | **29/29** |
| Unitários (`npx vitest run`) — Asaas processor/webhook, relatórios | **70/70** (5 arquivos) |
| Typecheck + ESLint | limpos |
| E2E manual via Playwright (fluxos acima) | sem erros de console/HTTP 5xx |

## Em desenvolvimento / pendente
- 05/12: migration `20261205000001_customers_quick_create.sql` (cadastro rápido de cliente sem CRM) pronta e testada (supabase/tests/010), aguardando o David aplicar em produção (bloco no fim de empresa/APLICAR-NO-SUPABASE.sql).
- Programa de indicação/parceiros (29/11): pronto e em produção. Comissões pagas manualmente via PIX; mês grátis concedido pelo superadmin em /admin/parceiros (não automático).
- Suite Playwright em `tests/e2e/` (auth, negócio, isolamento, API, site) — confirmar execução verde no CI.
- Cron de expiração: rota `/api/cron/expire-subscriptions` + `vercel.json` (diário 06:17 UTC); requer `CRON_SECRET` na Vercel.
- `/cadastro?plano=&ciclo=` ignora os parâmetros (deveria pré-selecionar o plano no checkout).
- Formulário de contato só grava em `contact_requests` (sem envio de e-mail).
- Convites: sem envio de e-mail — o admin copia o link.
- Sentry não instalado (DSN pendente).
- Módulos especializados (clínicas, salões, etc.) existem no catálogo/recomendações, sem telas próprias ainda.
- LGPD: exportação/exclusão de dados do titular é procedimento manual (ver `SECURITY.md`).

## Dependências externas (credenciais pendentes)
- Projeto Supabase de produção (URL, anon key, service role) + PITR.
- `ASAAS_API_KEY` (sandbox → produção) e `ASAAS_WEBHOOK_TOKEN`; webhook cadastrado no painel Asaas.
- `SENTRY_DSN`.
- Domínio + DNS wildcard `*.dominio` → Vercel; `NEXT_PUBLIC_ROOT_DOMAIN`.

## Erros conhecidos
- Nenhum crítico conhecido. Integração Asaas homologada em produção (teste real de R$ 5) com credenciais reais.

## Próximas tarefas
1. E2E verde no CI. 2. Configurar `CRON_SECRET` na Vercel. 3. Sandbox Asaas ponta a ponta. 5. Sentry. 6. Telas dos módulos especializados.

## Produção (2026-11-28)
- Deploy: https://nexora-app-black.vercel.app (Vercel `nexora-app`, branch `claude/exciting-einstein-n62o9a`).
- Supabase hospedado `fivkekfnztaaexhvorgj` (us-east-1): migrations 0001–0010 aplicadas via Management API e registradas em `supabase_migrations.schema_migrations`.
- Asaas **sandbox** configurado: `ASAAS_API_KEY` na Vercel, webhook "NEXORA" com 19 eventos e token compartilhado. Teste real (cobrança PIX de R$ 5 criada e excluída) chegou ao webhook e foi persistido.
- Cobranças avulsas (sem assinatura nem externalReference) agora são `ignored`, não `failed`.
- Pendente: homologação Asaas produção, domínio próprio + wildcard.

## Asaas produção (2026-11-28)
- `ASAAS_ENV=production` na Vercel; chave de produção e webhook "NEXORA" (19 eventos, token novo) cadastrados na conta real. Webhook de outro projeto do titular (DUEX3DSTORE) mantido intacto.
- Conta Asaas: comercial/documentação/geral APPROVED; dados bancários PENDING (afeta só saques).
- Ainda não houve cobrança real ponta a ponta — primeira compra do titular (plano Start via PIX) é o teste de homologação.
