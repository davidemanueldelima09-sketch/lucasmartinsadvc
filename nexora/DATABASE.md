# DATABASE — NEXORA

Postgres 17 (Supabase). Migrations em `supabase/migrations/` (ordem por timestamp). Tipos TS gerados em `src/lib/supabase/database.types.ts` (`npm run db:types`).

| Migration | Conteúdo |
|---|---|
| `..01_foundation` | extensões, enums, profiles, segments, modules, recomendações, plans, organizations, members, settings, domains, invitations, organization_modules, permissions, role_permissions, funções de autorização, audit_logs, notifications, rate_limits, contact_requests |
| `..02_business` | numeração, CRM, comercial, financeiro, estoque (+views), compras, produção, pessoas, serviços |
| `..03_billing_ai` | coupons, subscriptions, payment_transactions, invoices, asaas_webhook_events, ai_conversations, ai_messages, ai_usage |
| `..04_security` | RLS de todas as tabelas, guards de privilégio, triggers de auditoria, revokes de `anon` |
| `..05_functions` | RPCs transacionais e funções de relatório |
| `..06_reference_data` | permissões, papéis, planos, módulos, segmentos, recomendações |
| `..10_billing_extras` | `redeem_coupon` (atômico), `expire_subscriptions()` |

## Tabelas por domínio
- **Identidade/tenant:** profiles, organizations, organization_members, organization_settings, organization_domains, invitations, organization_modules.
- **Catálogo global:** segments, modules, segment_module_recommendations, plans, plan_features, permissions, role_permissions.
- **CRM:** customers, contacts, interactions, pipeline_stages, opportunities, campaigns.
- **Comercial:** product_categories, products, services, quotes, quote_items, orders, order_items, contracts.
- **Financeiro:** financial_accounts, financial_categories (com `dre_group`), cost_centers, financial_entries.
- **Estoque:** warehouses, stock_movements, inventory_counts, inventory_count_items; views `stock_levels`, `product_stock` (`security_invoker`).
- **Compras/Produção:** purchase_orders, purchase_order_items, bill_of_materials, production_orders.
- **Pessoas/Serviços:** departments, employees, tasks, goals, service_orders, appointments.
- **Billing:** plans, coupons, subscriptions, payment_transactions, invoices, asaas_webhook_events.
- **IA:** ai_conversations, ai_messages, ai_usage.
- **Infra:** audit_logs, notifications, notification_reads, rate_limits, document_sequences, contact_requests.

JSONB só em `audit_logs.changes` e `asaas_webhook_events.payload` (registros brutos), nunca como substituto relacional.

## Modelo de RLS
- Tabelas de negócio: helper `_apply_tenant_policies(tabela, área)` cria `select→área.read`, `insert/update→área.write`, `delete→área.delete` via `has_permission(organization_id, ...)` e o trigger de auditoria.
- Catálogo: leitura pública (`anon`, `authenticated`) quando ativo.
- Billing/assinatura: leitura por `billing.read` (subscriptions: qualquer membro); **escrita só service_role**.
- IA: conversas privadas por usuário; mensagens/uso gravados pelo servidor.
- Sem políticas (só service_role): rate_limits, contact_requests, document_sequences, coupons, asaas_webhook_events.

## Funções
Autorização: `is_superadmin`, `is_org_member`, `org_role_of`, `has_permission`, `org_has_module`, `org_plan_rank`, `_require_permission`.
RPCs: `create_organization`, `set_organization_modules`, `complete_onboarding`, `accept_invitation`, `transfer_stock`, `apply_inventory_count`, `confirm_order`, `cancel_order`, `convert_quote_to_order`, `receive_purchase_order`, `complete_production_order`, `settle_financial_entry`, `check_rate_limit`, `redeem_coupon`, `expire_subscriptions`.
Relatórios: `dashboard_summary`, `monthly_cashflow`, `dre_report`, `top_products`, `top_customers`, `expense_by_category`.

## Índices
Todos os acessos por tenant começam por `organization_id` (ex.: `orders (organization_id, status, issued_on desc)`, `financial_entries (organization_id, due_on)`). Únicos parciais: documento do cliente por org, SKU por org, uma assinatura viva por org, um convite pendente por e-mail.

## Testes
```bash
npm run db:start && npm run db:reset
npm run test:db     # roda supabase/tests/*.sql em transação com ROLLBACK
```
`001_tenant_isolation.sql` (29 asserções): isolamento SELECT/INSERT/UPDATE/DELETE entre empresas, FK composta, RPC em outra empresa, compra→estoque→venda→financeiro, cancelamento com estorno, alerta de estoque, auditoria, papéis viewer/member, anti-escalada (superadmin, papel próprio, assinatura), gating por plano, `anon`.

## Adicionar uma tabela de tenant
1. Nova migration com `organization_id`, `unique (organization_id, id)`, FKs compostas, índices `(organization_id, ...)`.
2. `select public._apply_tenant_policies('tabela','área');` — o helper é removido ao fim da 0004; recrie-o na nova migration ou escreva as 4 políticas explicitamente.
3. Testes em `supabase/tests/`. 4. `npm run db:types`.
