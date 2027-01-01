-- Log dos agentes: funções de início/fim só pelo serviço; tipos validados.
begin;
create temp table _r (name text, ok boolean);
grant all on _r to authenticated, anon;

select public.agent_inicio('qa', 'Rodar testes', 'abc1234');
insert into _r select 'início põe o agente para trabalhar', (select estado from public.agent_status where id = 'qa') = 'trabalhando';
select public.agent_fim('qa', 'Testes verdes', '{"commits":1}'::jsonb);
insert into _r select 'fim põe o agente para descansar', (select estado = 'descansando' and ultimo = 'Testes verdes' from public.agent_status where id = 'qa');
insert into _r select 'início e fim ficam no log', (select count(*) from public.agent_log where agent_id = 'qa' and tipo in ('inicio', 'fim')) = 2;
do $$ begin
  begin
    insert into public.agent_log (agent_id, tipo, texto) values ('qa', 'invalido', 'x');
    insert into _r values ('tipo inválido é recusado', false);
  exception when check_violation then insert into _r values ('tipo inválido é recusado', true);
  end;
  begin
    perform public.agent_inicio('naoexiste', 'x', null);
    insert into _r values ('agente desconhecido é recusado', false);
  exception when others then insert into _r values ('agente desconhecido é recusado', true);
  end;
end $$;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'log-normal@test.local');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
do $$ begin
  begin
    perform public.agent_inicio('eng', 'invasão', null);
    insert into _r values ('usuário comum não registra turno', false);
  exception when insufficient_privilege then insert into _r values ('usuário comum não registra turno', true);
  end;
end $$;
insert into _r select 'usuário comum não lê o log', (select count(*) from public.agent_log) = 0;
reset role;

select name, case when ok then 'ok' else 'FALHOU' end from _r;
do $$ begin if exists (select 1 from _r where not ok) then raise exception 'testes do log dos agentes falharam'; end if; end $$;
rollback;
