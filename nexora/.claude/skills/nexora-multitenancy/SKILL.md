---
name: nexora-multitenancy
description: Isolamento entre empresas, organização ativa, subdomínios, papéis e módulos por plano no NEXORA. Use ao lidar com organization_id, troca de empresa, convites, membros, slugs/subdomínios ou gating de módulos.
---

# Multi-tenancy NEXORA

## Modelo
- Tenant = `organizations`. Usuário ↔ empresas via `organization_members (role, status)`.
- Toda linha de negócio carrega `organization_id`; RLS por `has_permission(org, perm)`; FKs compostas impedem referências cruzadas.

## Organização ativa (`src/lib/auth/context.ts`)
Ordem: header `x-nexora-org` (subdomínio, injetado pelo proxy) → cookie `nx_org` (httpOnly) → `profiles.last_organization_id` → primeira associação. **Sempre** validada contra as associações do usuário. Troca: `switchOrganization` (`src/lib/actions/session.ts`) confere a associação antes de gravar o cookie.

## Subdomínios
`orgSlugFromHost(host, NEXT_PUBLIC_ROOT_DOMAIN)` em `src/lib/tenant.ts`. Reservados: `RESERVED_SLUGS` (`src/lib/utils/slug.ts`) **e** trigger `check_reserved_slug` — mantenha os dois sincronizados. Dev: `acme.localhost:3000`. Prod: DNS `*.dominio` → Vercel.

## Criação de empresa
RPC `create_organization(name, slug, segment, document, module_keys)`: org + owner + settings + trial Pro + módulos (núcleo + essenciais do segmento + escolhidos dentro do plano) + depósito, contas, categorias, etapas do funil. Limite 5/dia por usuário.

## Módulos e plano
`modules.min_plan_rank` vs `plans.rank` (`org_plan_rank`). Alteração só por `set_organization_modules` (valida `settings.manage` e plano). Páginas usam `requireModule("finance", "finance.read")`. Recomendados nunca são ativados sem escolha explícita.

## Membros e convites
- Papéis: owner > admin > manager > member > viewer (`role_permissions`).
- `guard_member_changes`: não muda o próprio papel; só owner mexe em owners; ≥1 owner.
- Convite: `invitations` (token 48 hex, 7 dias, e-mail precisa bater) → `/convite/[token]` → `accept_invitation`. Limite de usuários do plano conta convites pendentes.

## Checklist ao tocar em dados
- [ ] Query com `.eq("organization_id", ctx.org.id)` mesmo havendo RLS
- [ ] Nada de `organization_id` vindo do cliente
- [ ] Teste SQL com duas empresas (padrão em `supabase/tests/001_tenant_isolation.sql`: Ana/empresa A × Bruno/empresa B)
