-- NEXORA — Programa de indicação e parceiros (29/11/2026)
-- Cliente indica: a empresa indicada ganha 30 dias de avaliação; quem indicou ganha 1 mês grátis
-- quando a indicada vira pagante. Contador parceiro aprovado: 20% de comissão recorrente sobre
-- cada pagamento confirmado da indicada. Tudo registrado no banco; ninguém grava pela API.

create table public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9]{6,16}$'),
  kind text not null check (kind in ('customer', 'partner')),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'customer' and organization_id is not null) or (kind = 'partner' and organization_id is null))
);
create unique index referral_codes_org_unique on public.referral_codes (organization_id) where kind = 'customer';
create unique index referral_codes_partner_unique on public.referral_codes (owner_user_id) where kind = 'partner';

create table public.partners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(name) between 2 and 160),
  document text not null check (document ~ '^\d{11}$|^\d{14}$'),
  pix_key text not null check (length(pix_key) between 3 and 140),
  phone text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  commission_rate numeric(5,4) not null default 0.20 check (commission_rate between 0 and 0.5),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references public.referral_codes (id) on delete cascade,
  referred_org_id uuid not null unique references public.organizations (id) on delete cascade,
  status text not null default 'trial' check (status in ('trial', 'converted', 'canceled')),
  reward_status text not null default 'none' check (reward_status in ('none', 'pending', 'granted')),
  created_at timestamptz not null default now(),
  converted_at timestamptz,
  rewarded_at timestamptz
);
create index referrals_code_idx on public.referrals (code_id);

create table public.partner_commissions (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references public.partners (user_id) on delete cascade,
  referral_id uuid not null references public.referrals (id) on delete cascade,
  payment_transaction_id uuid not null unique references public.payment_transactions (id) on delete cascade,
  base_value numeric(12,2) not null,
  amount numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'canceled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index partner_commissions_partner_idx on public.partner_commissions (partner_user_id, created_at desc);

-- RLS: leitura do que é seu; escrita só por funções/servidor.
alter table public.referral_codes enable row level security;
alter table public.partners enable row level security;
alter table public.referrals enable row level security;
alter table public.partner_commissions enable row level security;

create policy referral_codes_select on public.referral_codes for select to authenticated
  using (owner_user_id = auth.uid() or (organization_id is not null and public.has_permission(organization_id, 'billing.read')) or public.is_superadmin());
create policy partners_select on public.partners for select to authenticated using (user_id = auth.uid() or public.is_superadmin());
create policy referrals_select on public.referrals for select to authenticated
  using (exists (select 1 from public.referral_codes c where c.id = code_id
                 and (c.owner_user_id = auth.uid() or (c.organization_id is not null and public.has_permission(c.organization_id, 'billing.read')))) or public.is_superadmin());
create policy partner_commissions_select on public.partner_commissions for select to authenticated using (partner_user_id = auth.uid() or public.is_superadmin());

revoke all on public.referral_codes, public.partners, public.referrals, public.partner_commissions from public, anon, authenticated;
grant select on public.referral_codes, public.partners, public.referrals, public.partner_commissions to authenticated;

-- Gera um código curto e único
create or replace function public._new_referral_code()
returns text language plpgsql volatile security definer set search_path = '' as $$
declare v text;
begin
  loop
    v := lower(substr(translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=', 'xyz'), 1, 8));
    v := regexp_replace(v, '[^a-z0-9]', 'k', 'g');
    exit when not exists (select 1 from public.referral_codes where code = v);
  end loop;
  return v;
end $$;

-- Código de indicação da empresa (cria na primeira vez). Exige acesso à cobrança da empresa.
create or replace function public.my_referral_code(p_org uuid)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare v text;
begin
  perform public._require_permission(p_org, 'billing.read');
  select code into v from public.referral_codes where organization_id = p_org and kind = 'customer';
  if v is null then
    insert into public.referral_codes (code, kind, owner_user_id, organization_id)
    values (public._new_referral_code(), 'customer', auth.uid(), p_org) returning code into v;
  end if;
  return v;
end $$;

-- Cadastro de parceiro (fica pendente até o superadmin aprovar)
create or replace function public.apply_partner(p_name text, p_document text, p_pix text, p_phone text default null)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_doc text := regexp_replace(coalesce(p_document, ''), '\D', '', 'g');
begin
  if auth.uid() is null then raise exception 'Não autenticado' using errcode = '28000'; end if;
  if not exists (select 1 from public.legal_acceptances where user_id = auth.uid() and document = 'terms') then
    raise exception 'Aceite os Termos de uso para continuar' using errcode = '22023';
  end if;
  insert into public.partners (user_id, name, document, pix_key, phone)
  values (auth.uid(), trim(p_name), v_doc, trim(p_pix), nullif(trim(coalesce(p_phone, '')), ''))
  on conflict (user_id) do update set name = excluded.name, document = excluded.document, pix_key = excluded.pix_key,
    phone = excluded.phone, status = case when public.partners.status = 'rejected' then 'pending' else public.partners.status end;
end $$;

-- Código do parceiro aprovado (cria na primeira vez)
create or replace function public.my_partner_code()
returns text language plpgsql volatile security definer set search_path = '' as $$
declare v text;
begin
  if not exists (select 1 from public.partners where user_id = auth.uid() and status = 'approved') then
    raise exception 'Parceria ainda não aprovada' using errcode = '42501';
  end if;
  select code into v from public.referral_codes where owner_user_id = auth.uid() and kind = 'partner';
  if v is null then
    insert into public.referral_codes (code, kind, owner_user_id) values (public._new_referral_code(), 'partner', auth.uid()) returning code into v;
  end if;
  return v;
end $$;

-- Vincula a empresa recém-criada a um código (chamado pelo servidor logo após o onboarding).
-- Bloqueia auto-indicação e empresa sem avaliação; dá +16 dias de avaliação (14 → 30).
create or replace function public.attach_referral(p_org uuid, p_code text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare c public.referral_codes; v_creator uuid;
begin
  select * into c from public.referral_codes where code = lower(trim(p_code));
  if c.id is null then return false; end if;
  select created_by into v_creator from public.organizations where id = p_org;
  if v_creator is null or v_creator = c.owner_user_id or c.organization_id = p_org then return false; end if;
  if c.kind = 'customer' and exists (select 1 from public.organization_members where organization_id = c.organization_id and user_id = v_creator) then
    return false; -- quem já é membro da empresa que indica não conta como indicação
  end if;
  if c.kind = 'partner' and not exists (select 1 from public.partners where user_id = c.owner_user_id and status = 'approved') then
    return false;
  end if;
  if exists (select 1 from public.referrals where referred_org_id = p_org) then return false; end if;
  if not exists (select 1 from public.subscriptions where organization_id = p_org and status = 'trialing') then return false; end if;
  insert into public.referrals (code_id, referred_org_id) values (c.id, p_org);
  update public.subscriptions
     set trial_ends_at = trial_ends_at + interval '16 days', current_period_end = current_period_end + interval '16 days'
   where organization_id = p_org and status = 'trialing';
  return true;
end $$;

-- Pagamento confirmado → indicação convertida; cliente que indicou ganha recompensa pendente;
-- parceiro aprovado ganha comissão (uma por pagamento — idempotente).
create or replace function public.referral_on_payment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.referrals; c public.referral_codes; p public.partners;
begin
  if new.status not in ('received', 'confirmed') then return new; end if;
  if tg_op = 'UPDATE' and old.status in ('received', 'confirmed') then return new; end if;
  select * into r from public.referrals where referred_org_id = new.organization_id;
  if r.id is null then return new; end if;
  select * into c from public.referral_codes where id = r.code_id;
  if r.status <> 'converted' then
    update public.referrals set status = 'converted', converted_at = now(),
      reward_status = case when c.kind = 'customer' then 'pending' else reward_status end
    where id = r.id;
  end if;
  if c.kind = 'partner' then
    select * into p from public.partners where user_id = c.owner_user_id and status = 'approved';
    if p.user_id is not null then
      insert into public.partner_commissions (partner_user_id, referral_id, payment_transaction_id, base_value, amount)
      values (p.user_id, r.id, new.id, new.value, round(new.value * p.commission_rate, 2))
      on conflict (payment_transaction_id) do nothing;
    end if;
  end if;
  return new;
end $$;
create trigger payment_transactions_referral after insert or update of status on public.payment_transactions
  for each row execute function public.referral_on_payment();

-- Estorno/chargeback cancela a comissão ainda não paga
create or replace function public.referral_on_refund()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status in ('refunded', 'refund_requested', 'chargeback') and old.status is distinct from new.status then
    update public.partner_commissions set status = 'canceled' where payment_transaction_id = new.id and status = 'pending';
  end if;
  return new;
end $$;
create trigger payment_transactions_referral_refund after update of status on public.payment_transactions
  for each row execute function public.referral_on_refund();

-- Privilégios
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('_new_referral_code','my_referral_code','apply_partner','my_partner_code','attach_referral','referral_on_payment','referral_on_refund')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
    if r.proname in ('my_referral_code', 'apply_partner', 'my_partner_code') then
      execute format('grant execute on function %s to authenticated', r.sig);
    end if;
  end loop;
end $$;
