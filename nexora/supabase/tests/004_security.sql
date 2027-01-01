-- =====================================================================
-- Testes anti-burla: assinatura vencida, módulos fora do plano,
-- avaliação repetida, funções protegidas e cobrança somente leitura.
-- =====================================================================
\set ON_ERROR_STOP on
\o /dev/null
begin;

create temporary table _results (name text, ok boolean, detail text) on commit drop;
create temporary table _ctx (k text primary key, v uuid) on commit drop;
grant all on _results, _ctx to authenticated, anon;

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
-- Executa SQL e registra se foi BLOQUEADO (erro) como esperado
create or replace function pg_temp.expect_denied(p_name text, p_sql text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    insert into _results values (p_name, false, 'executou sem erro');
  exception when others then
    insert into _results values (p_name, true, sqlerrm);
  end;
end; $$;

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-00000000c001', 'sec1@test.local', '{"full_name":"Sec Um"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c002', 'sec2@test.local', '{"full_name":"Sec Dois"}', 'authenticated', 'authenticated');
insert into public.legal_acceptances (user_id, document, version) select id, d, '2026-11-29' from auth.users, unnest(array['terms','privacy']) d where id::text like '00000000-0000-0000-0000-%';

-- 1) Primeira empresa: com avaliação; segunda empresa do mesmo usuário: sem avaliação
select pg_temp.login('00000000-0000-0000-0000-00000000c001');
insert into _ctx values ('a', public.create_organization('Sec A', 'sec-a', 'retail', '12345678000195', '{}'));
insert into _ctx values ('b', public.create_organization('Sec B', 'sec-b', 'retail', null, '{}'));
select pg_temp.logout();
insert into _results select 'primeira empresa recebe avaliação', (select status from public.subscriptions where organization_id = (select v from _ctx where k='a')) = 'trialing', null;
insert into _results select 'segunda empresa do mesmo usuário não recebe avaliação', (select status from public.subscriptions where organization_id = (select v from _ctx where k='b')) = 'expired', null;

-- 2) Mesmo CNPJ em outra conta: sem avaliação
select pg_temp.login('00000000-0000-0000-0000-00000000c002');
insert into _ctx values ('c', public.create_organization('Sec C', 'sec-c', 'retail', '12.345.678/0001-95', '{}'));
select pg_temp.logout();
insert into _results select 'CNPJ já usado não ganha nova avaliação', (select status from public.subscriptions where organization_id = (select v from _ctx where k='c')) = 'expired', null;

-- 3) Empresa com avaliação: escreve normalmente
select pg_temp.login('00000000-0000-0000-0000-00000000c001');
insert into public.customers (organization_id, name) values ((select v from _ctx where k='a'), 'Cliente ok');
insert into public.products (organization_id, name, price, cost) values ((select v from _ctx where k='a'), 'Produto sec', 10, 5);
insert into _results select 'empresa ativa cadastra cliente', exists (select 1 from public.customers where name = 'Cliente ok'), null;

-- 4) Empresa sem assinatura válida: lê, mas não escreve (nem pela API direta)
select pg_temp.expect_denied('empresa vencida não cadastra cliente',
  format('insert into public.customers (organization_id, name) values (%L, %L)', (select v from _ctx where k='b'), 'Cliente burla'));
insert into _results select 'empresa vencida continua lendo seus dados', (select count(*) from public.organizations where id = (select v from _ctx where k='b')) = 1, null;

-- 5) Módulo fora do plano/desativado não aceita escrita (produção é do plano Business)
insert into _results select 'pré-condição: há produto para tentar produzir', exists (select 1 from public.products where name = 'Produto sec'), null;
select pg_temp.expect_denied('módulo não contratado (produção) bloqueia escrita',
  format('insert into public.production_orders (organization_id, product_id, quantity) select %L, id, 1 from public.products where organization_id = %L limit 1',
    (select v from _ctx where k='a'), (select v from _ctx where k='a')));

-- 6) Ninguém altera a própria assinatura
update public.subscriptions set status = 'active', trial_ends_at = now() + interval '10 years' where organization_id = (select v from _ctx where k='b');
select pg_temp.logout();
insert into _results select 'usuário não ativa a própria assinatura', (select status from public.subscriptions where organization_id = (select v from _ctx where k='b')) = 'expired', null;

-- 7) Avaliação vencida bloqueia escrita
update public.subscriptions set trial_ends_at = now() - interval '1 day' where organization_id = (select v from _ctx where k='a');
select pg_temp.login('00000000-0000-0000-0000-00000000c001');
select pg_temp.expect_denied('avaliação vencida bloqueia escrita',
  format('insert into public.customers (organization_id, name) values (%L, %L)', (select v from _ctx where k='a'), 'Depois do trial'));
select pg_temp.logout();

-- 8) Funções internas não são executáveis por usuários nem visitantes
select pg_temp.login('00000000-0000-0000-0000-00000000c002');
select pg_temp.expect_denied('usuário não manipula o limitador de tentativas', $q$select public.check_rate_limit('login:vitima@x.com', 1, 3600)$q$);
select pg_temp.expect_denied('usuário não gera numeração de outra empresa', format($q$select public.next_document_number(%L, 'orders')$q$, (select v from _ctx where k='a')));
select pg_temp.logout();
set local role anon;
select pg_temp.expect_denied('visitante não cria empresa pela API', $q$select public.create_organization('X', 'x-anon', 'retail', null, '{}')$q$);
select pg_temp.expect_denied('visitante não consulta permissões', format($q$select public.has_permission(%L, 'crm.read')$q$, (select v from _ctx where k='a')));
reset role;

-- 10) Conta criada sem aceite dos Termos (ex.: direto pela API) não cria empresa
insert into auth.users (id, email, raw_user_meta_data, aud, role) values ('10000000-0000-0000-0000-00000000c003', 'semaceite@test.local', '{"full_name":"Sem Aceite"}', 'authenticated', 'authenticated');
select pg_temp.login('10000000-0000-0000-0000-00000000c003');
select pg_temp.expect_denied('sem aceite dos Termos não cria empresa', $q$select public.create_organization('Sem aceite', 'sem-aceite', 'retail', null, '{}')$q$);
select pg_temp.logout();

-- 9) Com verificação em duas etapas ativa, sessão só com senha (aal1) não acessa dados
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at)
  values (gen_random_uuid(), '00000000-0000-0000-0000-00000000c002', 'teste', 'totp', 'verified', now(), now());
select pg_temp.login('00000000-0000-0000-0000-00000000c002');
insert into _results select 'com 2FA ativo, sessão só com senha não lê dados', (select count(*) from public.organizations where id = (select v from _ctx where k='c')) = 0, null;
select pg_temp.logout();
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000c002', 'role', 'authenticated', 'aal', 'aal2')::text, true);
set local role authenticated;
insert into _results select 'com 2FA verificado (aal2), acesso normal', (select count(*) from public.organizations where id = (select v from _ctx where k='c')) = 1, null;
reset role;

-- Teste grátis por plano e "assinar agora"
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-00000000c011', 'plano1@test.local', '{"full_name":"Plano Um"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c012', 'plano2@test.local', '{"full_name":"Plano Dois"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c013', 'plano3@test.local', '{"full_name":"Plano Três"}', 'authenticated', 'authenticated');
insert into public.legal_acceptances (user_id, document, version) select id, d, '2026-11-29' from auth.users, unnest(array['terms','privacy']) d where id::text like '00000000-0000-0000-0000-00000000c01%';
select pg_temp.login('00000000-0000-0000-0000-00000000c011');
insert into _ctx values ('start', public.create_organization('Teste Start', 'teste-start', 'retail', null, '{}', 'start', 'trial'));
select pg_temp.logout();
select pg_temp.login('00000000-0000-0000-0000-00000000c012');
insert into _ctx values ('biz', public.create_organization('Teste Business', 'teste-biz', 'retail', null, '{}', 'business', 'trial'));
select pg_temp.logout();
select pg_temp.login('00000000-0000-0000-0000-00000000c013');
insert into _ctx values ('sub', public.create_organization('Assina Ja', 'assina-ja', 'retail', null, '{}', 'pro', 'subscribe'));
select pg_temp.expect_denied('assinar agora: sem pagamento não cadastra nada', format($q$insert into public.customers (organization_id, name) values (%L, 'X')$q$, (select v from _ctx where k='sub')));
select pg_temp.logout();
insert into _results select 'teste do Start dura 7 dias', (select trial_ends_at::date - created_at::date from public.subscriptions where organization_id = (select v from _ctx where k='start')) = 7, null;
insert into _results select 'teste do Business dura 1 dia', (select trial_ends_at::date - created_at::date from public.subscriptions where organization_id = (select v from _ctx where k='biz')) = 1, null;
insert into _results select 'teste usa o plano escolhido', (select p.code from public.subscriptions s join public.plans p on p.id = s.plan_id where s.organization_id = (select v from _ctx where k='biz')) = 'business', null;
insert into _results select 'assinar agora: empresa aguarda pagamento, sem teste', (select status = 'pending' and trial_ends_at <= now() from public.subscriptions where organization_id = (select v from _ctx where k='sub')), null;

\o
select name, case when ok then 'ok' else 'FALHOU' end as resultado, detail from _results order by ok, name;
do $$ begin
  if exists (select 1 from _results where not ok) then raise exception 'Testes de segurança falharam'; end if;
end $$;
rollback;
