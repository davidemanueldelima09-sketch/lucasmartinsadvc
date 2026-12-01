-- Gestão 3D: tabelas isoladas (prefixo g3d_) com segurança por loja (RLS).
create table if not exists public.g3d_lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  dono uuid not null default auth.uid() references auth.users on delete cascade,
  criado_em timestamptz not null default now()
);

create table if not exists public.g3d_membros (
  loja_id uuid not null references public.g3d_lojas on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  email text,
  papel text not null default 'membro' check (papel in ('dono', 'membro')),
  criado_em timestamptz not null default now(),
  primary key (loja_id, user_id)
);

create table if not exists public.g3d_registros (
  loja_id uuid not null references public.g3d_lojas on delete cascade,
  colecao text not null,
  id text not null,
  dados jsonb not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  primary key (loja_id, colecao, id)
);

create or replace function public.g3d_eh_membro(p_loja uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.g3d_membros where loja_id = p_loja and user_id = auth.uid())
$$;

create or replace function public.g3d_eh_dono(p_loja uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.g3d_lojas where id = p_loja and dono = auth.uid())
$$;

-- quem cria a loja vira membro "dono" automaticamente
create or replace function public.g3d_loja_criada() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.g3d_membros (loja_id, user_id, email, papel)
  values (new.id, new.dono, (select email from auth.users where id = new.dono), 'dono');
  return new;
end $$;
drop trigger if exists g3d_loja_criada on public.g3d_lojas;
create trigger g3d_loja_criada after insert on public.g3d_lojas for each row execute function public.g3d_loja_criada();

create or replace function public.g3d_toca_registro() returns trigger
language plpgsql as $$
begin new.atualizado_em := now(); new.atualizado_por := auth.uid(); return new; end $$;
drop trigger if exists g3d_toca_registro on public.g3d_registros;
create trigger g3d_toca_registro before update on public.g3d_registros for each row execute function public.g3d_toca_registro();

-- usada só pela função de equipe (service role) para achar contas existentes
create or replace function public.g3d_user_id_por_email(p_email text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1
$$;
revoke all on function public.g3d_user_id_por_email(text) from public, anon, authenticated;
grant execute on function public.g3d_user_id_por_email(text) to service_role;

alter table public.g3d_lojas enable row level security;
alter table public.g3d_membros enable row level security;
alter table public.g3d_registros enable row level security;

drop policy if exists g3d_lojas_ver on public.g3d_lojas;
create policy g3d_lojas_ver on public.g3d_lojas for select to authenticated using (public.g3d_eh_membro(id) or dono = auth.uid());
drop policy if exists g3d_lojas_criar on public.g3d_lojas;
create policy g3d_lojas_criar on public.g3d_lojas for insert to authenticated with check (dono = auth.uid());
drop policy if exists g3d_lojas_editar on public.g3d_lojas;
create policy g3d_lojas_editar on public.g3d_lojas for update to authenticated using (dono = auth.uid()) with check (dono = auth.uid());
drop policy if exists g3d_lojas_apagar on public.g3d_lojas;
create policy g3d_lojas_apagar on public.g3d_lojas for delete to authenticated using (dono = auth.uid());

drop policy if exists g3d_membros_ver on public.g3d_membros;
create policy g3d_membros_ver on public.g3d_membros for select to authenticated using (public.g3d_eh_membro(loja_id));
drop policy if exists g3d_membros_remover on public.g3d_membros;
create policy g3d_membros_remover on public.g3d_membros for delete to authenticated
  using ((public.g3d_eh_dono(loja_id) and papel <> 'dono') or (user_id = auth.uid() and papel <> 'dono'));

drop policy if exists g3d_registros_tudo on public.g3d_registros;
create policy g3d_registros_tudo on public.g3d_registros for all to authenticated
  using (public.g3d_eh_membro(loja_id)) with check (public.g3d_eh_membro(loja_id));

grant select, insert, update, delete on public.g3d_lojas, public.g3d_membros, public.g3d_registros to authenticated;
revoke all on public.g3d_lojas, public.g3d_membros, public.g3d_registros from anon;

-- sincronização em tempo real entre aparelhos
do $$ begin
  alter publication supabase_realtime add table public.g3d_registros;
exception when duplicate_object then null; end $$;
