-- NEXORA — Log detalhado dos agentes (30/11/2026)
-- Cada evento: quando começou, quando foi descansar, o que adicionou, editou ou excluiu
-- (arquivos, banco, publicação), com detalhes em JSON. Só o superadmin lê.

alter table public.agent_log
  add column if not exists tipo text not null default 'nota'
    check (tipo in ('inicio', 'fim', 'commit', 'adicionou', 'editou', 'excluiu', 'banco', 'publicou', 'erro', 'nota')),
  add column if not exists ref text check (char_length(ref) <= 80),
  add column if not exists detalhes jsonb check (detalhes is null or pg_column_size(detalhes) <= 65536);

create index if not exists agent_log_created_idx on public.agent_log (created_at desc);
create index if not exists agent_log_tipo_idx on public.agent_log (agent_id, tipo, created_at desc);

-- Começo do turno: status "trabalhando" + evento "inicio" (guarda o commit de partida em ref)
create or replace function public.agent_inicio(p_agent text, p_tarefa text, p_commit text default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare v_id bigint;
begin
  update public.agent_status set estado = 'trabalhando', tarefa = left(p_tarefa, 300), atualizado_em = now() where id = p_agent;
  if not found then raise exception 'Agente desconhecido: %', p_agent using errcode = '22023'; end if;
  insert into public.agent_log (agent_id, tipo, texto, ref)
  values (p_agent, 'inicio', left(coalesce(nullif(p_tarefa, ''), 'Começou o turno'), 600), left(p_commit, 80))
  returning id into v_id;
  return v_id;
end;
$$;

-- Fim do turno: status "descansando" + evento "fim" com o resumo
create or replace function public.agent_fim(p_agent text, p_resumo text, p_detalhes jsonb default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare v_id bigint;
begin
  update public.agent_status set estado = 'descansando', tarefa = null, ultimo = left(p_resumo, 600), atualizado_em = now() where id = p_agent;
  if not found then raise exception 'Agente desconhecido: %', p_agent using errcode = '22023'; end if;
  insert into public.agent_log (agent_id, tipo, texto, detalhes)
  values (p_agent, 'fim', left(coalesce(nullif(p_resumo, ''), 'Foi descansar'), 600), p_detalhes)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.agent_inicio(text, text, text) from public, anon, authenticated;
revoke all on function public.agent_fim(text, text, jsonb) from public, anon, authenticated;
