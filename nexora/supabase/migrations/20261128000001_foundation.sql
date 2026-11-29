-- =====================================================================
-- NEXORA — 0001 Foundation
-- Identidade, organizações (tenants), membros, RBAC, catálogo de módulos,
-- segmentos, planos, auditoria, notificações e rate limiting.
-- Convenções: snake_case, uuid PK, created_at/updated_at, organization_id
-- em toda tabela de tenant, RLS habilitado em TODAS as tabelas.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.org_role as enum ('owner', 'admin', 'manager', 'member', 'viewer');
create type public.module_tier as enum ('essential', 'recommended', 'optional');
create type public.recommendation_level as enum ('essential', 'recommended', 'optional');
create type public.billing_cycle as enum ('monthly', 'yearly');

-- ---------------------------------------------------------------------
-- Utilitários
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Perfis (1:1 com auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email extensions.citext,
  avatar_url text check (avatar_url is null or avatar_url ~ '^https?://'),
  phone text check (phone is null or char_length(phone) <= 30),
  is_superadmin boolean not null default false,
  last_organization_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data ->> 'full_name', 120), ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Impede que um usuário se promova a superadmin via update do próprio perfil.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_superadmin is distinct from old.is_superadmin
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Alteração de privilégio não permitida' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- ---------------------------------------------------------------------
-- Segmentos e módulos (catálogo global)
-- ---------------------------------------------------------------------
create table public.segments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]{2,40}$'),
  name text not null,
  description text not null default '',
  icon text not null default 'building-2',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9_]{2,40}$'),
  name text not null,
  description text not null default '',
  category text not null check (category in ('core','crm','sales','finance','inventory','purchasing','production','services','people','marketing','reports','ai','specialized')),
  icon text not null default 'box',
  min_plan_rank int not null default 1 check (min_plan_rank between 1 and 10),
  is_core boolean not null default false,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.segment_module_recommendations (
  segment_id uuid not null references public.segments (id) on delete cascade,
  module_id uuid not null references public.modules (id) on delete cascade,
  level public.recommendation_level not null,
  reason text not null default '',
  primary key (segment_id, module_id)
);
create index segment_module_recommendations_module_idx on public.segment_module_recommendations (module_id);

-- ---------------------------------------------------------------------
-- Planos
-- ---------------------------------------------------------------------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]{2,30}$'),
  name text not null,
  description text not null default '',
  rank int not null check (rank between 1 and 10),
  price_monthly numeric(12,2) not null check (price_monthly >= 0),
  price_yearly numeric(12,2) not null check (price_yearly >= 0),
  max_users int not null check (max_users > 0),
  max_storage_mb int not null default 1024,
  ai_messages_month int not null default 0 check (ai_messages_month >= 0),
  trial_days int not null default 14 check (trial_days between 0 and 60),
  is_public boolean not null default true,
  is_active boolean not null default true,
  highlight boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger plans_touch before update on public.plans
  for each row execute function public.touch_updated_at();

create table public.plan_features (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  label text not null,
  sort_order int not null default 0
);
create index plan_features_plan_idx on public.plan_features (plan_id);

-- ---------------------------------------------------------------------
-- Organizações (tenants)
-- ---------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  legal_name text,
  document text check (document is null or document ~ '^[0-9]{11}$|^[0-9]{14}$'),
  email extensions.citext,
  phone text,
  segment_id uuid references public.segments (id),
  logo_url text,
  status text not null default 'active' check (status in ('active','suspended','canceled')),
  onboarding_completed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index organizations_segment_idx on public.organizations (segment_id);
create trigger organizations_touch before update on public.organizations
  for each row execute function public.touch_updated_at();

-- Slugs reservados (subdomínios do sistema)
create or replace function public.check_reserved_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug in ('www','app','api','admin','auth','mail','status','docs','blog','help','suporte','nexora','static','cdn','dashboard') then
    raise exception 'Este endereço é reservado' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger organizations_reserved_slug before insert or update of slug on public.organizations
  for each row execute function public.check_reserved_slug();

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.org_role not null default 'member',
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id);
create trigger organization_members_touch before update on public.organization_members
  for each row execute function public.touch_updated_at();

alter table public.profiles
  add constraint profiles_last_org_fk foreign key (last_organization_id)
  references public.organizations (id) on delete set null;

create table public.organization_settings (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  timezone text not null default 'America/Sao_Paulo',
  currency text not null default 'BRL' check (currency ~ '^[A-Z]{3}$'),
  locale text not null default 'pt-BR',
  fiscal_year_start_month int not null default 1 check (fiscal_year_start_month between 1 and 12),
  primary_color text not null default '#FF168D' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  ai_enabled boolean not null default true,
  low_stock_alerts boolean not null default true,
  data_retention_days int not null default 1825 check (data_retention_days between 180 and 3650),
  updated_at timestamptz not null default now()
);
create trigger organization_settings_touch before update on public.organization_settings
  for each row execute function public.touch_updated_at();

create table public.organization_domains (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  domain text not null unique check (domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  verified_at timestamptz,
  verification_token text not null default encode(extensions.gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now()
);
create index organization_domains_org_idx on public.organization_domains (organization_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email extensions.citext not null,
  role public.org_role not null default 'member' check (role <> 'owner'),
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index invitations_org_idx on public.invitations (organization_id);
create unique index invitations_pending_unique on public.invitations (organization_id, email)
  where accepted_at is null and revoked_at is null;

create table public.organization_modules (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  module_id uuid not null references public.modules (id) on delete restrict,
  enabled boolean not null default true,
  source text not null default 'custom' check (source in ('essential','recommended','optional','custom')),
  enabled_by uuid references auth.users (id) on delete set null,
  enabled_at timestamptz not null default now(),
  primary key (organization_id, module_id)
);
create index organization_modules_module_idx on public.organization_modules (module_id);

-- ---------------------------------------------------------------------
-- RBAC
-- ---------------------------------------------------------------------
create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null
);

create table public.role_permissions (
  role public.org_role not null,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role, permission_key)
);

-- ---------------------------------------------------------------------
-- Funções de autorização (security definer, estáveis, search_path fixo)
-- ---------------------------------------------------------------------
create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_superadmin from public.profiles p where p.id = auth.uid()), false);
$$;

create or replace function public.is_org_member(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.organization_id = org
      and m.user_id = auth.uid()
      and m.status = 'active'
      and o.status <> 'canceled'
  );
$$;

create or replace function public.org_role_of(org uuid)
returns public.org_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.organization_members m
  where m.organization_id = org and m.user_id = auth.uid() and m.status = 'active';
$$;

create or replace function public.has_permission(org uuid, perm text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    join public.role_permissions rp on rp.role = m.role
    where m.organization_id = org
      and m.user_id = auth.uid()
      and m.status = 'active'
      and o.status = 'active'
      and rp.permission_key = perm
  );
$$;

-- Verdadeiro se o módulo está ativo para a organização.
create or replace function public.org_has_module(org uuid, module_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_modules om
    join public.modules mo on mo.id = om.module_id
    where om.organization_id = org and om.enabled and mo.key = module_key
  );
$$;

revoke all on function public.is_superadmin() from public;
revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.org_role_of(uuid) from public;
revoke all on function public.has_permission(uuid, text) from public;
revoke all on function public.org_has_module(uuid, text) from public;
grant execute on function public.is_superadmin() to authenticated, service_role;
grant execute on function public.is_org_member(uuid) to authenticated, service_role;
grant execute on function public.org_role_of(uuid) to authenticated, service_role;
grant execute on function public.has_permission(uuid, text) to authenticated, service_role;
grant execute on function public.org_has_module(uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Auditoria
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid references public.organizations (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('insert','update','delete','login','export','admin','billing','ai','settings')),
  entity text not null,
  entity_id text,
  summary text,
  changes jsonb,
  ip inet,
  created_at timestamptz not null default now()
);
create index audit_logs_org_created_idx on public.audit_logs (organization_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

-- Trigger genérico: registra diffs de linhas de tabelas de tenant.
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_id text;
  v_changes jsonb;
  k text;
begin
  if tg_op = 'DELETE' then
    v_org := (to_jsonb(old) ->> 'organization_id')::uuid;
    v_id := to_jsonb(old) ->> 'id';
    v_changes := jsonb_build_object('old', to_jsonb(old));
  elsif tg_op = 'INSERT' then
    v_org := (to_jsonb(new) ->> 'organization_id')::uuid;
    v_id := to_jsonb(new) ->> 'id';
    v_changes := jsonb_build_object('new', to_jsonb(new));
  else
    v_org := (to_jsonb(new) ->> 'organization_id')::uuid;
    v_id := to_jsonb(new) ->> 'id';
    v_changes := '{}'::jsonb;
    for k in select jsonb_object_keys(to_jsonb(new)) loop
      if k not in ('updated_at') and (to_jsonb(new) -> k) is distinct from (to_jsonb(old) -> k) then
        v_changes := v_changes || jsonb_build_object(k, jsonb_build_object('from', to_jsonb(old) -> k, 'to', to_jsonb(new) -> k));
      end if;
    end loop;
    if v_changes = '{}'::jsonb then
      return new;
    end if;
  end if;

  insert into public.audit_logs (organization_id, actor_id, action, entity, entity_id, changes)
  values (v_org, auth.uid(), lower(tg_op), tg_table_name, v_id, v_changes);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Notificações
-- ---------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade, -- null = todos os membros
  kind text not null default 'info' check (kind in ('info','success','warning','danger','billing','ai')),
  title text not null,
  body text not null default '',
  href text check (href is null or href ~ '^/'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_org_user_idx on public.notifications (organization_id, user_id, created_at desc);

create table public.notification_reads (
  notification_id uuid not null references public.notifications (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notification_id, user_id)
);

-- ---------------------------------------------------------------------
-- Rate limiting (janela fixa, compartilhado entre instâncias serverless)
-- ---------------------------------------------------------------------
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);

create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  insert into public.rate_limits (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;

  -- limpeza oportunista
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_max;
end;
$$;
revoke all on function public.check_rate_limit(text, int, int) from public;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- ---------------------------------------------------------------------
-- Contato (site institucional)
-- ---------------------------------------------------------------------
create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email extensions.citext not null,
  company text check (company is null or char_length(company) <= 120),
  phone text check (phone is null or char_length(phone) <= 30),
  message text not null check (char_length(message) between 10 and 4000),
  status text not null default 'new' check (status in ('new','in_progress','closed')),
  created_at timestamptz not null default now()
);
