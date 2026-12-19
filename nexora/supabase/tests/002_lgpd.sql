-- =====================================================================
-- Testes de banco: exclusão definitiva de organização (LGPD).
-- Transação com ROLLBACK ao final. Uso: npm run test:db
-- =====================================================================
\set ON_ERROR_STOP on
\o /dev/null
begin;

create temporary table _results (name text, ok boolean, detail text) on commit drop;
create temporary table _ctx (k text primary key, v uuid) on commit drop;
grant all on _results, _ctx to authenticated;

create or replace function pg_temp.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  execute 'set local role authenticated';
end; $$;
create or replace function pg_temp.logout() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
end; $$;

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'dono@lgpd.test', '{"full_name":"Dono"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a2', 'membro@lgpd.test', '{"full_name":"Membro"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b1', 'outro@lgpd.test', '{"full_name":"Outro"}', 'authenticated', 'authenticated');
insert into public.legal_acceptances (user_id, document, version) select id, d, '2026-11-29' from auth.users, unnest(array['terms','privacy']) d where id::text like '00000000-0000-0000-0000-%';

-- Empresa A com dados interligados (pedido confirmado → estoque + financeiro)
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
insert into _ctx values ('a', public.create_organization('LGPD A', 'lgpd-a', 'retail', null, '{}'));
insert into public.customers (organization_id, name) values ((select v from _ctx where k='a'), 'Cliente A');
insert into public.products (organization_id, name, price, cost) values ((select v from _ctx where k='a'), 'Produto A', 10, 5);
insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity)
  select (select v from _ctx where k='a'), p.id, (select id from public.warehouses where organization_id = (select v from _ctx where k='a') and is_default), 'in', 10
  from public.products p where p.organization_id = (select v from _ctx where k='a');
insert into public.orders (organization_id, customer_id)
  select (select v from _ctx where k='a'), id from public.customers where organization_id = (select v from _ctx where k='a');
insert into _ctx select 'order', id from public.orders where organization_id = (select v from _ctx where k='a');
insert into public.order_items (organization_id, order_id, product_id, description, quantity, unit_price)
  select (select v from _ctx where k='a'), (select v from _ctx where k='order'), id, 'Produto A', 2, 10
  from public.products where organization_id = (select v from _ctx where k='a');
select public.confirm_order((select v from _ctx where k='a'), (select v from _ctx where k='order'));
select pg_temp.logout();

-- Empresa B (não pode ser afetada)
select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
insert into _ctx values ('b', public.create_organization('LGPD B', 'lgpd-b', 'services', null, '{}'));
insert into public.customers (organization_id, name) values ((select v from _ctx where k='b'), 'Cliente B');
select pg_temp.logout();

insert into public.organization_members (organization_id, user_id, role)
values ((select v from _ctx where k='a'), '00000000-0000-0000-0000-0000000000a2', 'admin');

-- Admin (não proprietário) não exclui
select pg_temp.login('00000000-0000-0000-0000-0000000000a2');
do $$ begin
  perform public.delete_organization((select v from _ctx where k='a'), 'lgpd-a');
  insert into _results values ('não proprietário não exclui a empresa', false, 'permitido');
exception when insufficient_privilege then
  insert into _results values ('não proprietário não exclui a empresa', true, null);
end $$;
select pg_temp.logout();

-- Dono de outra empresa não exclui A
select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  perform public.delete_organization((select v from _ctx where k='a'), 'lgpd-a');
  insert into _results values ('proprietário de outra empresa não exclui A', false, 'permitido');
exception when insufficient_privilege then
  insert into _results values ('proprietário de outra empresa não exclui A', true, null);
end $$;
select pg_temp.logout();

-- Confirmação errada
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  perform public.delete_organization((select v from _ctx where k='a'), 'outra-coisa');
  insert into _results values ('confirmação errada é recusada', false, 'permitido');
exception when invalid_parameter_value then
  insert into _results values ('confirmação errada é recusada', true, null);
end $$;
select pg_temp.logout();

-- Assinatura paga ativa bloqueia
update public.subscriptions set status = 'active', asaas_subscription_id = 'sub_lgpd_test'
 where organization_id = (select v from _ctx where k='a');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  perform public.delete_organization((select v from _ctx where k='a'), 'lgpd-a');
  insert into _results values ('assinatura paga ativa bloqueia exclusão', false, 'permitido');
exception when object_not_in_prerequisite_state then
  insert into _results values ('assinatura paga ativa bloqueia exclusão', true, null);
end $$;
select pg_temp.logout();

-- Plano cancelado: exclusão permitida e em cascata
update public.subscriptions set cancel_at_period_end = true where organization_id = (select v from _ctx where k='a');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select public.delete_organization((select v from _ctx where k='a'), '  LGPD-A ');
select pg_temp.logout();

insert into _results select 'organização excluída', not exists (select 1 from public.organizations where id = (select v from _ctx where k='a')), null;
insert into _results select 'dados em cascata removidos',
  not exists (select 1 from public.customers where organization_id = (select v from _ctx where k='a'))
  and not exists (select 1 from public.orders where organization_id = (select v from _ctx where k='a'))
  and not exists (select 1 from public.stock_movements where organization_id = (select v from _ctx where k='a'))
  and not exists (select 1 from public.financial_entries where organization_id = (select v from _ctx where k='a'))
  and not exists (select 1 from public.subscriptions where organization_id = (select v from _ctx where k='a'))
  and not exists (select 1 from public.organization_members where organization_id = (select v from _ctx where k='a')), null;
insert into _results select 'registro resumido da exclusão mantido',
  exists (select 1 from public.audit_logs where organization_id is null and entity = 'organizations' and entity_id = (select v from _ctx where k='a')::text), null;
insert into _results select 'usuários continuam existindo',
  (select count(*) from public.profiles where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2')) = 2, null;
insert into _results select 'outra empresa intacta',
  exists (select 1 from public.organizations where id = (select v from _ctx where k='b'))
  and (select count(*) from public.customers where organization_id = (select v from _ctx where k='b')) = 1, null;
insert into _results select 'auditoria volta a funcionar após a exclusão',
  coalesce(current_setting('nexora.purging_org', true), '') = '', null;

\o
\pset format aligned
select case when ok then 'PASS' else 'FAIL' end as result, name, detail from _results order by ok, name;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from _results;
do $$ begin
  if exists (select 1 from _results where not ok) then raise exception 'Falhas nos testes de banco'; end if;
end $$;
rollback;
