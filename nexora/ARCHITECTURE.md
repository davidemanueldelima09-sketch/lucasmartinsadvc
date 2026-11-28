# ARCHITECTURE — NEXORA

## Visão geral
Monólito modular Next.js 16 (App Router) sobre Supabase. A **segurança mora no banco** (RLS + funções), a aplicação valida entrada e orquestra.

```mermaid
flowchart LR
  B[Navegador] -->|HTTPS| P[src/proxy.ts<br/>sessão + subdomínio]
  P --> RSC[Server Components / Server Actions<br/>requireOrg / requirePermission]
  RSC -->|JWT do usuário| SB[(Supabase Postgres<br/>RLS + RPC)]
  RSC -->|service_role, após checagem| SB
  W[Asaas] -->|webhook + token| WH[/api/webhooks/asaas/]
  WH -->|persist-first| SB
  RSC --> AI[/api/ai/chat/] -->|tools read-only, RLS| SB
  AI --> AN[Anthropic API]
```

## Fluxo de uma requisição
1. **`src/proxy.ts`**: remove `x-nexora-org` vindo do cliente; resolve slug do host (`orgSlugFromHost`) e injeta o header; renova a sessão Supabase; redireciona anônimos de `/app`, `/admin`, `/onboarding`, `/checkout` para `/login?next=`.
2. **Layout `/app`**: `requireOrg()` (React `cache`) carrega usuário, perfil, associações, org ativa (subdomínio → cookie `nx_org` → `last_organization_id` → primeira), permissões do papel, módulos ativos e assinatura. Sem empresa → `/onboarding`; onboarding incompleto → `/onboarding/modulos`.
3. **Páginas** consultam com o cliente do usuário (`src/lib/supabase/server.ts`) **sempre** com `.eq("organization_id", ctx.org.id)`; a RLS garante o isolamento mesmo se o filtro faltar.
4. **Mutations**: server actions validam com Zod, checam permissão/módulo e gravam; operações multi-tabela chamam RPCs transacionais.

## Modelo multi-tenant
```mermaid
erDiagram
  organizations ||--o{ organization_members : tem
  organizations ||--|| organization_settings : tem
  organizations ||--o{ organization_modules : ativa
  organizations ||--o{ subscriptions : assina
  organizations ||--o{ customers : "organization_id"
  customers ||--o{ orders : "(organization_id, customer_id)"
  orders ||--o{ order_items : "(organization_id, order_id)"
```
- Toda tabela de negócio tem `organization_id` e `unique (organization_id, id)`.
- **FKs compostas** `(organization_id, x_id) → parent(organization_id, id)`: impossível um pedido da empresa A referenciar cliente da empresa B, mesmo via API direta.
- Papel por associação (`organization_members.role`): owner, admin, manager, member, viewer → `role_permissions` → `has_permission(org, 'area.acao')`.

## Regras de negócio transacionais (RPC)
`create_organization`, `set_organization_modules`, `confirm_order`, `cancel_order`, `convert_quote_to_order`, `receive_purchase_order`, `complete_production_order`, `transfer_stock`, `apply_inventory_count`, `settle_financial_entry`, `accept_invitation`. Todas `SECURITY DEFINER`, `search_path=''`, começam com `_require_permission(org, perm)`. Relatórios (`dashboard_summary`, `monthly_cashflow`, `dre_report`, `top_products`, `top_customers`, `expense_by_category`) são `SECURITY INVOKER` → RLS do usuário.

Triggers: totais de documentos, desconto, bloqueio de itens fora de rascunho, numeração sequencial, alerta de estoque baixo, auditoria genérica (`audit_row_change`), proteções de privilégio.

## Motor de recursos (CRUD genérico)
`src/lib/resources/registry.ts` descreve ~28 cadastros (tabela, colunas, campos, filtros, select com relações). Daí saem:
- Lista server-side com busca sanitizada, filtros, paginação (`resource-list.tsx`);
- Formulário client (`resource-form.tsx`) + `saveResource` (Zod gerado por `buildSchema`, `organization_id` do contexto);
- Rotas: `src/app/app/[section]/[resource]/{page,novo,[id]}` e wrappers explícitos onde há página de detalhe dedicada (pedidos, orçamentos, compras, OP, inventários, clientes).

## Subdomínios
`acme.<ROOT_DOMAIN>` → proxy injeta `x-nexora-org: acme`; `/` reescreve para `/app`. O slug só é aceito se o usuário for membro. Slugs reservados no banco e em `src/lib/utils/slug.ts`. Produção: DNS wildcard `*.dominio` apontando para a Vercel + domínio wildcard no projeto.

## Pastas
```
src/app/(site)       site público          src/app/(auth)   login/cadastro
src/app/onboarding   criação da empresa    src/app/app      painel do tenant
src/app/admin        superadmin            src/app/api      webhooks, IA, relatórios
src/lib/auth         contexto/RBAC         src/lib/resources motor CRUD
src/lib/actions      server actions        src/lib/integrations/asaas
src/lib/ai           NEXORA AI             supabase/migrations, supabase/tests
```
