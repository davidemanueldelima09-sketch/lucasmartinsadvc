-- Itens de plano: nada anunciado que o sistema não tem (revisão jurídica de 01/12/2026).
begin;
create temp table _r (name text, ok boolean);
insert into _r select 'sem "Subdomínio próprio"', not exists (select 1 from public.plan_features where label ilike '%subdom%');
insert into _r select 'sem "Módulos especializados por segmento"', not exists (select 1 from public.plan_features where label ilike '%especializados%');
insert into _r select 'sem promessa de suporte por e-mail/prioritário', not exists (select 1 from public.plan_features where label ilike 'suporte%');
insert into _r select 'Start e Business com atendimento pelo formulário', (select count(*) from public.plan_features pf join public.plans p on p.id = pf.plan_id where pf.label = 'Atendimento pelo formulário de contato' and p.code in ('start','business')) = 2;
select name, case when ok then 'ok' else 'FALHOU' end from _r;
do $$ begin if exists (select 1 from _r where not ok) then raise exception 'testes de itens de plano falharam'; end if; end $$;
rollback;
