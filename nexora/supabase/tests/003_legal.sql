-- Aceites legais: usuário vê só os próprios; ninguém grava/altera pela API.
begin;
create temp table _r (name text, ok boolean);
grant all on _r to authenticated, anon;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'legal-a@test.local'), ('00000000-0000-0000-0000-0000000000b2', 'legal-b@test.local');
insert into public.legal_acceptances (user_id, document, version) values
  ('00000000-0000-0000-0000-0000000000a1', 'terms', '2026-11-29'),
  ('00000000-0000-0000-0000-0000000000b2', 'terms', '2026-11-29');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into _r select 'usuário vê apenas o próprio aceite', (select count(*) from public.legal_acceptances) = 1;
do $$ begin
  begin
    insert into public.legal_acceptances (user_id, document, version) values ('00000000-0000-0000-0000-0000000000a1', 'terms', '2026-11-29');
    insert into _r values ('usuário não grava aceite pela API', false);
  exception when others then insert into _r values ('usuário não grava aceite pela API', true);
  end;
end $$;
update public.legal_acceptances set version = '2000-01-01';
insert into _r select 'usuário não altera aceite', (select count(*) from public.legal_acceptances where version = '2000-01-01') = 0;

reset role;
select name, case when ok then 'ok' else 'FALHOU' end from _r;
do $$ begin if exists (select 1 from _r where not ok) then raise exception 'testes de aceite legal falharam'; end if; end $$;
rollback;
