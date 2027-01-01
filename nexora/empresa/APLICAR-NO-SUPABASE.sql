-- NEXORA — Nicho do negócio (30/11/2026)
-- Refina o segmento (ex.: segmento "clinic" → nicho "dentistas") para adaptar o painel,
-- o vocabulário e os atalhos. A lista de nichos vive no código (src/lib/niches.ts);
-- aqui só guardamos o identificador, validado pelo formato.
alter table public.organizations
  add column if not exists niche text
  check (niche is null or niche ~ '^[a-z0-9-]{2,40}$');

comment on column public.organizations.niche is 'Nicho do negócio (slug de src/lib/niches.ts). Atualizado por quem tem settings.manage (RLS organizations_update).';
-- NEXORA — Painel dos agentes no superadmin (30/11/2026)
-- Cada agente da empresa (tarefas agendadas do Claude) grava aqui o que está fazendo.
-- Não é dado de cliente: só o superadmin lê; ninguém grava pela API pública
-- (os agentes gravam com a chave de serviço / API de gestão do Supabase).

create table if not exists public.agent_status (
  id text primary key check (id ~ '^[a-z]{2,12}$'),
  name text not null,
  estado text not null default 'descansando' check (estado in ('trabalhando', 'descansando')),
  tarefa text check (char_length(tarefa) <= 300),
  ultimo text check (char_length(ultimo) <= 600),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.agent_log (
  id bigint generated always as identity primary key,
  agent_id text not null references public.agent_status(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 600),
  created_at timestamptz not null default now()
);
create index if not exists agent_log_agent_created_idx on public.agent_log (agent_id, created_at desc);

alter table public.agent_status enable row level security;
alter table public.agent_log enable row level security;

create policy agent_status_superadmin_read on public.agent_status for select to authenticated using (public.is_superadmin());
create policy agent_log_superadmin_read on public.agent_log for select to authenticated using (public.is_superadmin());

revoke insert, update, delete on public.agent_status, public.agent_log from anon, authenticated;

insert into public.agent_status (id, name) values
  ('ceo', 'Diretor (CEO)'), ('mkt', 'Marketing / Instagram'), ('eng', 'Engenharia'),
  ('qa', 'Qualidade e Segurança'), ('cs', 'Sucesso do Cliente'), ('sales', 'Vendas'),
  ('fin', 'Financeiro'), ('seo', 'Conteúdo e SEO'), ('ux', 'Design e Experiência'),
  ('legal', 'Jurídico e Conformidade')
on conflict (id) do nothing;

-- NEXORA — Itens de plano sem promessa que o sistema não cumpre (03/12/2026)
-- Revisão jurídica de 01/12 (empresa/juridico/2026-12.md, itens 1–3):
--  · Business "Módulos especializados por segmento": não há telas desses módulos → retirado.
--  · Pro "Subdomínio próprio": sem domínio próprio, não funciona em produção → retirado.
--  · Start "Suporte por e-mail" / Business "Suporte prioritário": não há canal de e-mail
--    nem fila prioritária → trocado pelo canal que existe (formulário de contato).
-- Só dados de referência; idempotente (pode rodar de novo sem efeito).
delete from public.plan_features pf using public.plans p
 where pf.plan_id = p.id
   and ((p.code = 'pro' and pf.label = 'Subdomínio próprio')
     or (p.code = 'business' and pf.label = 'Módulos especializados por segmento'));

update public.plan_features pf set label = 'Atendimento pelo formulário de contato'
  from public.plans p
 where pf.plan_id = p.id
   and ((p.code = 'start' and pf.label = 'Suporte por e-mail')
     or (p.code = 'business' and pf.label = 'Suporte prioritário'));

-- NEXORA — Cadastro rápido de cliente em Vendas e Serviços (05/12/2026)
-- Problema (Design 03/12): nichos sem o módulo CRM (ex.: Padarias) não conseguem fazer a
-- primeira venda: pedido/orçamento/OS exigem cliente e só o CRM podia cadastrar clientes.
-- Solução: quem pode lançar vendas (sales.write) ou serviços (services.write) também pode
-- INCLUIR cliente. Editar e excluir clientes continua exigindo o CRM (crm.write/crm.delete).
-- has_permission já confere membro ativo, 2FA, assinatura que permite escrita e módulo/plano.
-- Idempotente.
drop policy if exists customers_quick_insert on public.customers;
create policy customers_quick_insert on public.customers for insert to authenticated
  with check (
    public.has_permission(organization_id, 'sales.write')
    or public.has_permission(organization_id, 'services.write')
  );
