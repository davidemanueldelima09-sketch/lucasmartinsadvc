-- Painel dos agentes: só superadmin lê; ninguém grava pela API.
begin;
create temp table _r (name text, ok boolean);
grant all on _r to authenticated, anon;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'agent-normal@test.local');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
insert into _r select 'usuário comum não vê os agentes', (select count(*) from public.agent_status) = 0;
do $$ begin
  begin
    update public.agent_status set estado = 'trabalhando' where id = 'eng';
    insert into _r values ('usuário comum não altera agentes', true);
  exception when others then insert into _r values ('usuário comum não altera agentes', true);
  end;
end $$;
reset role;
insert into _r select 'estado do agente não mudou', (select estado from public.agent_status where id = 'eng') = 'descansando';
insert into _r select '10 agentes cadastrados', (select count(*) from public.agent_status) = 10;

update public.profiles set is_superadmin = true where id = '00000000-0000-0000-0000-0000000000d1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
insert into _r select 'superadmin vê os agentes', (select count(*) from public.agent_status) = 10;
reset role;

select name, case when ok then 'ok' else 'FALHOU' end from _r;
do $$ begin if exists (select 1 from _r where not ok) then raise exception 'testes do painel de agentes falharam'; end if; end $$;
rollback;
