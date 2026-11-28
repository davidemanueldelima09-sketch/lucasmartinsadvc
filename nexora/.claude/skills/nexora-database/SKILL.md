---
name: nexora-database
description: Migrations, RLS, RPCs, índices e tipos do Postgres/Supabase do NEXORA. Use ao criar/alterar tabelas, políticas, funções SQL, views ou ao rodar/escrever testes de banco no nexora/supabase.
---

# Banco de dados NEXORA

## Fluxo de migration
```bash
# nova migration (nunca editar migration já aplicada em produção)
touch supabase/migrations/$(date +%Y%m%d%H%M%S)_descricao.sql
npm run db:reset        # local: recria e aplica tudo
npm run test:db         # testes SQL
npm run db:types        # regenera src/lib/supabase/database.types.ts
```
Em ambiente compartilhado/sem reset: `psql "$DB_URL" -f arquivo.sql`.

## Tabela de tenant — modelo
```sql
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null,
  plate text not null check (plate ~ '^[A-Z0-9-]{7,8}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, customer_id)
    references public.customers (organization_id, id) on delete cascade
);
create index vehicles_org_plate_idx on public.vehicles (organization_id, plate);
```
RLS: o helper `_apply_tenant_policies` é **removido** no fim da `..04_security.sql`. Em migration nova, recrie-o temporariamente (copie de 0004) ou escreva as políticas:
```sql
alter table public.vehicles enable row level security;
create policy vehicles_select on public.vehicles for select to authenticated using (public.has_permission(organization_id, 'services.read'));
create policy vehicles_insert on public.vehicles for insert to authenticated with check (public.has_permission(organization_id, 'services.write'));
create policy vehicles_update on public.vehicles for update to authenticated using (public.has_permission(organization_id, 'services.write')) with check (public.has_permission(organization_id, 'services.write'));
create policy vehicles_delete on public.vehicles for delete to authenticated using (public.has_permission(organization_id, 'services.delete'));
revoke all on public.vehicles from anon;
create trigger vehicles_audit after insert or update or delete on public.vehicles for each row execute function public.audit_row_change();
```

## RPC — modelo
```sql
create or replace function public.minha_operacao(p_org uuid, p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_permission(p_org, 'sales.write');
  -- sempre filtrar por organization_id = p_org; tabelas qualificadas com public.
end; $$;
revoke all on function public.minha_operacao(uuid, uuid) from public;
grant execute on function public.minha_operacao(uuid, uuid) to authenticated;
```
Erros de regra com códigos tratados por `friendlyDbError`: `22023` (inválido), `23514` (saldo), `55000` (estado), `P0002` (não encontrado), `54000` (limite).

## Regras
- Dinheiro `numeric(14,2)`, quantidade `numeric(14,3)`; `check` em domínios (status, UF, documento).
- Views com `with (security_invoker = true)`.
- JSONB não substitui relação. Dados de referência em migration, não em seed.
- Índices começando por `organization_id`.

## Validação
- [ ] Teste em `supabase/tests/NNN_*.sql` cobrindo isolamento entre 2 empresas
- [ ] `npm run test:db` verde; `npm run db:types` e `npx tsc --noEmit`
- [ ] Atualizar `DATABASE.md`
