-- =====================================================================
-- Programa de indicação e parceiros: bônus, conversão, comissões e anti-burla.
-- =====================================================================
\set ON_ERROR_STOP on
\o /dev/null
begin;
create temporary table _results (name text, ok boolean, detail text) on commit drop;
create temporary table _ctx (k text primary key, v text) on commit drop;
grant all on _results, _ctx to authenticated, anon;
create or replace function pg_temp.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  execute 'set local role authenticated';
end; $$;
create or replace function pg_temp.logout() returns void language plpgsql as $$
begin execute 'reset role'; perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true); end; $$;
create or replace function pg_temp.expect_denied(p_name text, p_sql text) returns void language plpgsql as $$
begin
  begin execute p_sql; insert into _results values (p_name, false, 'executou sem erro');
  exception when others then insert into _results values (p_name, true, sqlerrm); end;
end; $$;

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000000d1', 'indica@test.local', '{"full_name":"Quem Indica"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000d2', 'indicado@test.local', '{"full_name":"Indicado"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000d3', 'contador@test.local', '{"full_name":"Contador"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000d4', 'cliente-contador@test.local', '{"full_name":"Cliente do Contador"}', 'authenticated', 'authenticated');
insert into public.legal_acceptances (user_id, document, version) select id, d, '2026-11-29' from auth.users, unnest(array['terms','privacy']) d where id::text like '00000000-0000-0000-0000-0000000000d%';

-- Cliente A cria empresa e pega seu código
select pg_temp.login('00000000-0000-0000-0000-0000000000d1');
insert into _ctx values ('orgA', public.create_organization('Indica Ltda', 'indica-ltda', 'retail', null, '{}')::text);
insert into _ctx select 'codeA', public.my_referral_code((select v::uuid from _ctx where k='orgA'));
insert into _results select 'código de indicação é gerado e estável', (select public.my_referral_code((select v::uuid from _ctx where k='orgA'))) = (select v from _ctx where k='codeA'), null;
-- auto-indicação: segunda empresa de A não vincula
insert into _ctx values ('orgA2', public.create_organization('Indica Filial', 'indica-filial', 'retail', null, '{}')::text);
select pg_temp.logout();
insert into _results select 'auto-indicação é recusada', public.attach_referral((select v::uuid from _ctx where k='orgA2'), (select v from _ctx where k='codeA')) = false, null;

-- B cria empresa pelo link de A
select pg_temp.login('00000000-0000-0000-0000-0000000000d2');
insert into _ctx values ('orgB', public.create_organization('Indicada SA', 'indicada-sa', 'retail', null, '{}')::text);
select pg_temp.expect_denied('usuário não cria indicação pela API', format($q$select public.attach_referral(%L, %L)$q$, (select v from _ctx where k='orgB'), (select v from _ctx where k='codeA')));
select pg_temp.expect_denied('usuário não grava na tabela de indicações', format($q$insert into public.referrals (code_id, referred_org_id) select id, %L from public.referral_codes limit 1$q$, (select v from _ctx where k='orgB')));
select pg_temp.logout();
insert into _results select 'indicação válida é vinculada', public.attach_referral((select v::uuid from _ctx where k='orgB'), (select v from _ctx where k='codeA')), null;
insert into _results select 'indicado ganha 7 dias a mais de avaliação (Pro: 3 + 7)',
  (select trial_ends_at::date - created_at::date from public.subscriptions where organization_id = (select v::uuid from _ctx where k='orgB')) = 10, null;
insert into _results select 'a mesma empresa não é vinculada duas vezes', public.attach_referral((select v::uuid from _ctx where k='orgB'), (select v from _ctx where k='codeA')) = false, null;

-- Pagamento confirmado de B → conversão e recompensa pendente para A
insert into public.payment_transactions (organization_id, asaas_payment_id, status, value, raw_status, paid_at)
values ((select v::uuid from _ctx where k='orgB'), 'pay_ref_b1', 'received', 289, 'RECEIVED', now());
insert into _results select 'pagamento converte a indicação e libera o mês grátis',
  (select status = 'converted' and reward_status = 'pending' from public.referrals where referred_org_id = (select v::uuid from _ctx where k='orgB')), null;
select pg_temp.login('00000000-0000-0000-0000-0000000000d1');
insert into _results select 'quem indicou vê a indicação', (select count(*) from public.referrals) = 1, null;
select pg_temp.logout();

-- Parceiro: aprovado na hora, mas só recebe repasse 7 dias depois de cadastrar/trocar a chave PIX
select pg_temp.login('00000000-0000-0000-0000-0000000000d3');
select public.apply_partner('Contabilidade Teste', '12345678000195', 'pix@contabil.test', 'EMAIL', '11999990000');
select pg_temp.expect_denied('parceiro não altera o próprio cadastro direto', $q$update public.partners set commission_rate = 0.5$q$);
select pg_temp.logout();
insert into _results select 'cadastro de parceiro é aprovado automaticamente', (select status from public.partners where user_id = '00000000-0000-0000-0000-0000000000d3') = 'approved', null;
select pg_temp.login('00000000-0000-0000-0000-0000000000d3');
insert into _ctx select 'codeP', public.my_partner_code();
select pg_temp.logout();

-- Cliente do contador paga duas vezes → duas comissões de 20%; repetir o evento não duplica
select pg_temp.login('00000000-0000-0000-0000-0000000000d4');
insert into _ctx values ('orgC', public.create_organization('Cliente do Contador', 'cliente-contador', 'retail', null, '{}')::text);
select pg_temp.logout();
select public.attach_referral((select v::uuid from _ctx where k='orgC'), (select v from _ctx where k='codeP'));
insert into public.payment_transactions (organization_id, asaas_payment_id, status, value, raw_status, paid_at) values
  ((select v::uuid from _ctx where k='orgC'), 'pay_ref_c1', 'received', 649, 'RECEIVED', now()),
  ((select v::uuid from _ctx where k='orgC'), 'pay_ref_c2', 'pending', 649, 'PENDING', null);
update public.payment_transactions set status = 'confirmed', paid_at = now() where asaas_payment_id = 'pay_ref_c2';
update public.payment_transactions set status = 'received' where asaas_payment_id = 'pay_ref_c2';
insert into _results select 'comissão recorrente de 20% por pagamento, sem duplicar',
  (select count(*) = 2 and sum(amount) = 259.60 from public.partner_commissions where partner_user_id = '00000000-0000-0000-0000-0000000000d3'), null;
update public.payment_transactions set status = 'refunded' where asaas_payment_id = 'pay_ref_c2';
insert into _results select 'estorno cancela a comissão pendente',
  (select pc.status from public.partner_commissions pc join public.payment_transactions t on t.id = pc.payment_transaction_id where t.asaas_payment_id = 'pay_ref_c2') = 'canceled', null;
-- Repasse automático (PIX)
insert into _results select 'chave PIX recém-cadastrada não recebe repasse (7 dias)', not exists (select 1 from public.claim_partner_payout('00000000-0000-0000-0000-0000000000d3', 0, null)), null;
update public.partners set pix_changed_at = now() - interval '8 days' where user_id = '00000000-0000-0000-0000-0000000000d3';
insert into _results select 'comissão recente (< 30 dias) não entra no repasse', not exists (select 1 from public.claim_partner_payout('00000000-0000-0000-0000-0000000000d3', 30, null)), null;
insert into _results select 'acima do limite fica para aprovação manual',
  (select over_limit and payout_id is null from public.claim_partner_payout('00000000-0000-0000-0000-0000000000d3', 0, 10)) and not exists (select 1 from public.partner_payouts where partner_user_id = '00000000-0000-0000-0000-0000000000d3'), null;
insert into _ctx select 'payout', payout_id::text from public.claim_partner_payout('00000000-0000-0000-0000-0000000000d3', 0, null);
insert into _results select 'repasse soma só comissões válidas (estornada fica fora)', (select amount from public.partner_payouts where partner_user_id = '00000000-0000-0000-0000-0000000000d3') = 129.80, null;
insert into _results select 'repasse em andamento impede outro em paralelo', not exists (select 1 from public.claim_partner_payout('00000000-0000-0000-0000-0000000000d3', 0, null)), null;
select public.finish_partner_payout((select v::uuid from _ctx where k='payout'), 'failed', null, 'saldo insuficiente');
insert into _results select 'falha na transferência devolve a comissão para pendente',
  (select count(*) from public.partner_commissions where status = 'pending' and payout_id is null and partner_user_id = '00000000-0000-0000-0000-0000000000d3') = 1, null;
delete from _ctx where k = 'payout';
insert into _ctx select 'payout', payout_id::text from public.claim_partner_payout('00000000-0000-0000-0000-0000000000d3', 0, null);
select public.finish_partner_payout((select v::uuid from _ctx where k='payout'), 'sent', 'tra_test_1', null);
insert into _results select 'transferência enviada marca a comissão como paga',
  (select count(*) from public.partner_commissions where status = 'paid' and partner_user_id = '00000000-0000-0000-0000-0000000000d3') = 1, null;
select pg_temp.login('00000000-0000-0000-0000-0000000000d3');
select pg_temp.expect_denied('parceiro não dispara repasse pela API', $q$select * from public.claim_partner_payout('00000000-0000-0000-0000-0000000000d3', 0, null)$q$);
select pg_temp.expect_denied('parceiro não finaliza repasse pela API', format($q$select public.finish_partner_payout(%L, 'sent')$q$, (select v from _ctx where k='payout')));
insert into _results select 'parceiro vê os próprios repasses', (select count(*) from public.partner_payouts) = 2, null;
select public.apply_partner('Contabilidade Teste', '12345678000195', 'outra@chave.test', 'EMAIL', '11999990000');
select pg_temp.logout();
insert into _results select 'trocar a chave PIX reinicia a espera de 7 dias', (select status = 'approved' and pix_changed_at > now() - interval '1 minute' from public.partners where user_id = '00000000-0000-0000-0000-0000000000d3'), null;

-- Validação automática de transferência (webhook do Asaas)
insert into _results select 'Asaas: aprova transferência criada pelo sistema', public.validate_partner_transfer('tra_test_1', 129.80, 'pix@contabil.test'), null;
insert into _results select 'Asaas: não aprova a mesma transferência duas vezes', not public.validate_partner_transfer('tra_test_1', 129.80, 'pix@contabil.test'), null;
insert into _results select 'Asaas: recusa transferência desconhecida', not public.validate_partner_transfer('tra_hacker', 5000, 'ladrao@x.test'), null;
select pg_temp.login('00000000-0000-0000-0000-0000000000d3');
select pg_temp.expect_denied('usuário não aprova transferência pela API', $q$select public.validate_partner_transfer('x', 1, 'y')$q$);
select pg_temp.logout();

select pg_temp.login('00000000-0000-0000-0000-0000000000d1');
insert into _results select 'outro usuário não vê repasses do parceiro', (select count(*) from public.partner_payouts) = 0, null;
insert into _results select 'outro usuário não vê comissões do parceiro', (select count(*) from public.partner_commissions) = 0, null;
select pg_temp.logout();

\o
select name, case when ok then 'ok' else 'FALHOU' end as resultado, detail from _results order by ok, name;
do $$ begin if exists (select 1 from _results where not ok) then raise exception 'Testes do programa de indicação falharam'; end if; end $$;
rollback;
