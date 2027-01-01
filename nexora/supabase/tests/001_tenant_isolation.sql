-- =====================================================================
-- Testes de banco: isolamento multi-tenant, RBAC e regras de negócio.
-- Executa dentro de uma transação e desfaz tudo ao final (ROLLBACK).
-- Uso: npm run test:db   (requer `supabase start`)
-- =====================================================================
\set ON_ERROR_STOP on
\o /dev/null
begin;

create temporary table _results (name text, ok boolean, detail text) on commit drop;
grant all on _results to authenticated, anon;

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

-- Usuários: Ana (empresa A), Bruno (empresa B), Carla (membro viewer de A), Davi (member de A)
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('00000000-0000-0000-0000-00000000000a', 'ana@a.test', '{"full_name":"Ana"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'bruno@b.test', '{"full_name":"Bruno"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'carla@a.test', '{"full_name":"Carla"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000d', 'davi@a.test', '{"full_name":"Davi"}', 'authenticated', 'authenticated');
insert into public.legal_acceptances (user_id, document, version) select id, d, '2026-11-29' from auth.users, unnest(array['terms','privacy']) d where id::text like '00000000-0000-0000-0000-%';

create temporary table _ctx (k text primary key, v uuid) on commit drop;
grant all on _ctx to authenticated;

-- Ana cria empresa A
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
insert into _ctx values ('org_a', public.create_organization('Empresa A', 'empresa-a', 'retail', null, array['purchasing','reports']));
select pg_temp.logout();

-- Bruno cria empresa B
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
insert into _ctx values ('org_b', public.create_organization('Empresa B', 'empresa-b', 'services', null, '{}'));
insert into public.customers (organization_id, name, document) values ((select v from _ctx where k='org_b'), 'Cliente Secreto B', '12345678000199');
insert into _ctx select 'cust_b', id from public.customers where name = 'Cliente Secreto B';
select pg_temp.logout();

-- Carla (viewer) e Davi (member) em A
insert into public.organization_members (organization_id, user_id, role) values
  ((select v from _ctx where k='org_a'), '00000000-0000-0000-0000-00000000000c', 'viewer'),
  ((select v from _ctx where k='org_a'), '00000000-0000-0000-0000-00000000000d', 'member');

-- ---------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-00000000000a');

insert into _results select 'onboarding cria estrutura padrão',
  (select count(*) from public.warehouses where organization_id = (select v from _ctx where k='org_a')) = 1
  and (select count(*) from public.pipeline_stages where organization_id = (select v from _ctx where k='org_a')) = 6
  and (select status from public.subscriptions where organization_id = (select v from _ctx where k='org_a')) = 'trialing', null;

insert into _results select 'módulos essenciais do segmento ativados + escolhidos',
  (select count(*) from public.organization_modules om join public.modules m on m.id = om.module_id
    where om.organization_id = (select v from _ctx where k='org_a') and m.key in ('crm','sales','inventory','finance','purchasing','reports','dashboard')) = 7
  and not exists (select 1 from public.organization_modules om join public.modules m on m.id = om.module_id
    where om.organization_id = (select v from _ctx where k='org_a') and m.key = 'production'), 'módulo não escolhido não deve ser ativado sem consentimento';

insert into _results select 'Ana não enxerga clientes da empresa B (SELECT)',
  (select count(*) from public.customers where name = 'Cliente Secreto B') = 0, null;

insert into _results select 'Ana não enxerga a organização B',
  (select count(*) from public.organizations where slug = 'empresa-b') = 0, null;

do $$ begin
  insert into public.customers (organization_id, name) values ((select v from _ctx where k='org_b'), 'Invasor');
  insert into _results values ('Ana não insere dados na empresa B', false, 'insert permitido');
exception when insufficient_privilege or check_violation then
  insert into _results values ('Ana não insere dados na empresa B', true, null);
end $$;

with upd as (update public.customers set name = 'hack' where organization_id = (select v from _ctx where k='org_b') returning 1)
insert into _results select 'Ana não altera dados da empresa B (UPDATE)', (select count(*) from upd) = 0, null;

with del as (delete from public.customers where organization_id = (select v from _ctx where k='org_b') returning 1)
insert into _results select 'Ana não exclui dados da empresa B (DELETE)', (select count(*) from del) = 0, null;

do $$ begin
  perform public.confirm_order((select v from _ctx where k='org_b'), gen_random_uuid());
  insert into _results values ('RPC bloqueia operação em outra empresa', false, 'permitido');
exception when insufficient_privilege then
  insert into _results values ('RPC bloqueia operação em outra empresa', true, null);
end $$;

-- FK composta impede referência cruzada (IDOR): pedido em A apontando para cliente de B
do $$ begin
  insert into public.orders (organization_id, customer_id)
  values ((select v from _ctx where k='org_a'), (select v from _ctx where k='cust_b'));
  insert into _results values ('FK composta impede referência cruzada entre tenants', false, 'permitido');
exception when foreign_key_violation then
  insert into _results values ('FK composta impede referência cruzada entre tenants', true, null);
end $$;

-- Fluxo de venda completo: compra → estoque → venda → financeiro
insert into public.suppliers (organization_id, name) values ((select v from _ctx where k='org_a'), 'Fornecedor X');
insert into public.products (organization_id, name, sku, price, cost, min_stock) values ((select v from _ctx where k='org_a'), 'Café 1kg', 'CAF1', 80, 0, 5);
insert into _ctx select 'prod', id from public.products where sku = 'CAF1' and organization_id = (select v from _ctx where k='org_a');
insert into public.purchase_orders (organization_id, supplier_id) select (select v from _ctx where k='org_a'), id from public.suppliers where name = 'Fornecedor X';
insert into _ctx select 'po', id from public.purchase_orders where organization_id = (select v from _ctx where k='org_a');
insert into public.purchase_order_items (organization_id, purchase_order_id, product_id, quantity, unit_cost)
  values ((select v from _ctx where k='org_a'), (select v from _ctx where k='po'), (select v from _ctx where k='prod'), 10, 40);
select public.receive_purchase_order((select v from _ctx where k='org_a'), (select v from _ctx where k='po'));

insert into _results select 'recebimento de compra gera entrada de estoque e conta a pagar',
  (select quantity from public.product_stock where product_id = (select v from _ctx where k='prod')) = 10
  and (select amount from public.financial_entries where purchase_order_id = (select v from _ctx where k='po')) = 400
  and (select cost from public.products where id = (select v from _ctx where k='prod')) = 40, null;

insert into public.customers (organization_id, name, status) values ((select v from _ctx where k='org_a'), 'Cliente A1', 'lead');
insert into _ctx select 'cust', id from public.customers where name = 'Cliente A1';
insert into public.orders (organization_id, customer_id, discount) values ((select v from _ctx where k='org_a'), (select v from _ctx where k='cust'), 10);
insert into _ctx select 'order', id from public.orders where customer_id = (select v from _ctx where k='cust');
insert into public.order_items (organization_id, order_id, product_id, description, quantity, unit_price)
  values ((select v from _ctx where k='org_a'), (select v from _ctx where k='order'), (select v from _ctx where k='prod'), 'Café 1kg', 6, 80);

insert into _results select 'total do pedido recalculado com desconto',
  (select total from public.orders where id = (select v from _ctx where k='order')) = 470, null;

select public.confirm_order((select v from _ctx where k='org_a'), (select v from _ctx where k='order'));

insert into _results select 'confirmação baixa estoque, gera recebível e ativa cliente',
  (select quantity from public.product_stock where product_id = (select v from _ctx where k='prod')) = 4
  and (select amount from public.financial_entries where order_id = (select v from _ctx where k='order')) = 470
  and (select status from public.customers where id = (select v from _ctx where k='cust')) = 'active', null;

insert into _results select 'alerta de estoque baixo gerado ao cruzar o mínimo',
  exists (select 1 from public.notifications where organization_id = (select v from _ctx where k='org_a') and title like 'Estoque baixo%'), null;

do $$ begin
  insert into public.order_items (organization_id, order_id, description, quantity, unit_price)
  values ((select v from _ctx where k='org_a'), (select v from _ctx where k='order'), 'extra', 1, 1);
  insert into _results values ('itens bloqueados após confirmação', false, 'permitido');
exception when object_not_in_prerequisite_state then
  insert into _results values ('itens bloqueados após confirmação', true, null);
end $$;

select public.cancel_order((select v from _ctx where k='org_a'), (select v from _ctx where k='order'));
insert into _results select 'cancelamento estorna estoque e cancela recebível',
  (select quantity from public.product_stock where product_id = (select v from _ctx where k='prod')) = 10
  and (select status from public.financial_entries where order_id = (select v from _ctx where k='order')) = 'canceled', null;

insert into _results select 'auditoria registra alterações',
  (select count(*) from public.audit_logs where organization_id = (select v from _ctx where k='org_a') and entity = 'orders') >= 2, null;

insert into _results select 'dashboard_summary responde', (public.dashboard_summary((select v from _ctx where k='org_a')) ->> 'customers_total')::int = 1, null;

do $$ begin
  update public.profiles set is_superadmin = true where id = auth.uid();
  insert into _results values ('usuário não se promove a superadmin', false, 'permitido');
exception when insufficient_privilege then
  insert into _results values ('usuário não se promove a superadmin', true, null);
end $$;

do $$ begin
  perform public.set_organization_modules((select v from _ctx where k='org_a'), array['crm','production']);
  insert into _results values ('plano bloqueia módulo acima do contratado', false, 'permitido');
exception when insufficient_privilege then
  insert into _results values ('plano bloqueia módulo acima do contratado', true, null);
end $$;

do $$ begin
  update public.subscriptions set status = 'active' where organization_id = (select v from _ctx where k='org_a');
  if found then
    insert into _results values ('cliente não ativa assinatura sozinho', false, 'update permitido');
  else
    insert into _results values ('cliente não ativa assinatura sozinho', true, null);
  end if;
exception when insufficient_privilege then
  insert into _results values ('cliente não ativa assinatura sozinho', true, null);
end $$;

select pg_temp.logout();

-- ---------------------------------------------------------------------
-- Viewer (Carla): lê, mas não escreve; não vê financeiro
select pg_temp.login('00000000-0000-0000-0000-00000000000c');
insert into _results select 'viewer lê clientes da própria empresa', (select count(*) from public.customers) = 1, null;
insert into _results select 'viewer não vê financeiro', (select count(*) from public.financial_entries) = 0, null;
do $$ begin
  insert into public.customers (organization_id, name) values ((select v from _ctx where k='org_a'), 'Novo');
  insert into _results values ('viewer não cria registros', false, 'permitido');
exception when insufficient_privilege then
  insert into _results values ('viewer não cria registros', true, null);
end $$;
do $$ begin
  update public.organization_members set role = 'owner' where user_id = auth.uid();
  if found then insert into _results values ('viewer não escala o próprio papel', false, 'permitido');
  else insert into _results values ('viewer não escala o próprio papel', true, null); end if;
exception when insufficient_privilege then
  insert into _results values ('viewer não escala o próprio papel', true, null);
end $$;
select pg_temp.logout();

-- Member (Davi): opera vendas mas não exclui e não vê auditoria
select pg_temp.login('00000000-0000-0000-0000-00000000000d');
with del as (delete from public.customers returning 1)
insert into _results select 'member não exclui clientes', (select count(*) from del) = 0, null;
insert into _results select 'member não lê auditoria', (select count(*) from public.audit_logs) = 0, null;
insert into _results select 'member não lê transações de pagamento', (select count(*) from public.payment_transactions) = 0, null;
select pg_temp.logout();

-- Anônimo
set local role anon;
do $$ begin
  perform 1 from public.customers limit 1;
  insert into _results values ('anon não acessa tabelas de tenant', false, 'permitido');
exception when insufficient_privilege then
  insert into _results values ('anon não acessa tabelas de tenant', true, null);
end $$;
insert into _results select 'anon lê catálogo de planos', (select count(*) from public.plans) = 3, null;
reset role;

-- ---------------------------------------------------------------------
\o
\pset format aligned
select case when ok then 'PASS' else 'FAIL' end as result, name, detail from _results order by ok, name;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from _results;
do $$ begin
  if exists (select 1 from _results where not ok) then
    raise exception 'Falhas nos testes de banco';
  end if;
end $$;
rollback;
