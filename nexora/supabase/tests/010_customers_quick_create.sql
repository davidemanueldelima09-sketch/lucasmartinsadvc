-- Cadastro rápido de cliente sem CRM: quem lança vendas inclui cliente; editar segue no CRM.
begin;
create temp table _r (name text, ok boolean);
grant all on _r to authenticated, anon;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'quick-owner@test.local'),
  ('00000000-0000-0000-0000-0000000000e2', 'quick-viewer@test.local'),
  ('00000000-0000-0000-0000-0000000000e3', 'quick-outsider@test.local');
insert into public.organizations (id, name, slug, created_by) values
  ('00000000-0000-0000-0000-00000000e0a1', 'Padaria Teste', 'padaria-teste-quick', '00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-00000000e0b2', 'Outra', 'outra-teste-quick', '00000000-0000-0000-0000-0000000000e3');
insert into public.organization_members (organization_id, user_id, role, status) values
  ('00000000-0000-0000-0000-00000000e0a1', '00000000-0000-0000-0000-0000000000e1', 'owner', 'active'),
  ('00000000-0000-0000-0000-00000000e0a1', '00000000-0000-0000-0000-0000000000e2', 'viewer', 'active'),
  ('00000000-0000-0000-0000-00000000e0b2', '00000000-0000-0000-0000-0000000000e3', 'owner', 'active');
insert into public.subscriptions (organization_id, plan_id, status, price, trial_ends_at)
  select o, (select id from public.plans where code = 'pro'), 'trialing', 0, now() + interval '3 days'
  from unnest(array['00000000-0000-0000-0000-00000000e0a1', '00000000-0000-0000-0000-00000000e0b2']::uuid[]) o
  on conflict do nothing;
-- Só Vendas ativo (sem CRM)
delete from public.organization_modules where organization_id = '00000000-0000-0000-0000-00000000e0a1';
insert into public.organization_modules (organization_id, module_id)
  select '00000000-0000-0000-0000-00000000e0a1', id from public.modules where key = 'sales';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
insert into public.customers (organization_id, name) values ('00000000-0000-0000-0000-00000000e0a1', 'Consumidor final');
insert into _r select 'dono inclui cliente com Vendas e sem CRM',
  exists (select 1 from public.customers where organization_id = '00000000-0000-0000-0000-00000000e0a1' and name = 'Consumidor final');
update public.customers set name = 'Alterado' where organization_id = '00000000-0000-0000-0000-00000000e0a1';
insert into _r select 'sem CRM não edita cliente',
  not exists (select 1 from public.customers where organization_id = '00000000-0000-0000-0000-00000000e0a1' and name = 'Alterado');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
do $$ begin
  begin
    insert into public.customers (organization_id, name) values ('00000000-0000-0000-0000-00000000e0a1', 'Do leitor');
    insert into _r values ('leitor não inclui cliente', false);
  exception when insufficient_privilege then insert into _r values ('leitor não inclui cliente', true);
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e3","role":"authenticated"}', true);
do $$ begin
  begin
    insert into public.customers (organization_id, name) values ('00000000-0000-0000-0000-00000000e0a1', 'Invasor');
    insert into _r values ('outra empresa não inclui cliente', false);
  exception when insufficient_privilege then insert into _r values ('outra empresa não inclui cliente', true);
  end;
end $$;

reset role;
-- Sem Vendas e sem Serviços: nada de incluir
delete from public.organization_modules where organization_id = '00000000-0000-0000-0000-00000000e0a1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
do $$ begin
  begin
    insert into public.customers (organization_id, name) values ('00000000-0000-0000-0000-00000000e0a1', 'Sem módulo');
    insert into _r values ('sem Vendas/Serviços/CRM não inclui cliente', false);
  exception when insufficient_privilege then insert into _r values ('sem Vendas/Serviços/CRM não inclui cliente', true);
  end;
end $$;

reset role;
select name, case when ok then 'ok' else 'FALHOU' end from _r;
do $$ begin if exists (select 1 from _r where not ok) then raise exception 'testes de cadastro rápido falharam'; end if; end $$;
rollback;
