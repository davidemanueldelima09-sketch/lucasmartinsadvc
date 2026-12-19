-- NEXORA — Pagamento automático de comissões de parceiros via PIX (Asaas)
-- Só entra no repasse comissão com 30+ dias (passado o prazo de arrependimento/estorno) e
-- cujo pagamento continua confirmado. Cada repasse é travado antes de chamar o Asaas,
-- então duas execuções simultâneas não pagam a mesma comissão duas vezes.

alter table public.partners add column pix_key_type text check (pix_key_type in ('CPF', 'CNPJ', 'EMAIL', 'PHONE', 'EVP'));
update public.partners set pix_key_type = case
  when pix_key like '%@%' then 'EMAIL'
  when pix_key ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then 'EVP'
  when regexp_replace(pix_key, '\D', '', 'g') = document and length(document) = 14 then 'CNPJ'
  when regexp_replace(pix_key, '\D', '', 'g') = document and length(document) = 11 then 'CPF'
  else 'PHONE' end;

create table public.partner_payouts (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references public.partners (user_id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  pix_key text not null,
  pix_key_type text not null,
  status text not null default 'processing' check (status in ('processing', 'sent', 'failed', 'unknown')),
  asaas_transfer_id text,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index partner_payouts_partner_idx on public.partner_payouts (partner_user_id, created_at desc);
alter table public.partner_payouts enable row level security;
create policy partner_payouts_select on public.partner_payouts for select to authenticated using (partner_user_id = auth.uid() or public.is_superadmin());
revoke all on public.partner_payouts from public, anon, authenticated;
grant select on public.partner_payouts to authenticated;

alter table public.partner_commissions add column payout_id uuid references public.partner_payouts (id) on delete set null;
alter table public.partner_commissions drop constraint partner_commissions_status_check;
alter table public.partner_commissions add constraint partner_commissions_status_check check (status in ('pending', 'processing', 'paid', 'canceled'));

-- Cadastro do parceiro agora informa o tipo da chave PIX
drop function public.apply_partner(text, text, text, text);
create function public.apply_partner(p_name text, p_document text, p_pix text, p_pix_type text, p_phone text default null)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_doc text := regexp_replace(coalesce(p_document, ''), '\D', '', 'g');
begin
  if auth.uid() is null then raise exception 'Não autenticado' using errcode = '28000'; end if;
  if not exists (select 1 from public.legal_acceptances where user_id = auth.uid() and document = 'terms') then
    raise exception 'Aceite os Termos de uso para continuar' using errcode = '22023';
  end if;
  if p_pix_type not in ('CPF', 'CNPJ', 'EMAIL', 'PHONE', 'EVP') then raise exception 'Tipo de chave PIX inválido' using errcode = '22023'; end if;
  insert into public.partners (user_id, name, document, pix_key, pix_key_type, phone)
  values (auth.uid(), trim(p_name), v_doc, trim(p_pix), p_pix_type, nullif(trim(coalesce(p_phone, '')), ''))
  on conflict (user_id) do update set name = excluded.name, document = excluded.document, pix_key = excluded.pix_key,
    pix_key_type = excluded.pix_key_type, phone = excluded.phone,
    -- trocar a chave PIX de um parceiro aprovado exige nova análise (protege contra conta invadida)
    status = case when public.partners.status = 'rejected' then 'pending'
                  when public.partners.pix_key is distinct from excluded.pix_key then 'pending'
                  else public.partners.status end;
end $$;

-- Separa as comissões elegíveis num repasse. Retorna o repasse criado, ou nada.
-- p_max: acima desse total o repasse não é criado (fica para aprovação manual).
create function public.claim_partner_payout(p_partner uuid, p_hold_days int, p_max numeric)
returns table (payout_id uuid, amount numeric, over_limit boolean)
language plpgsql volatile security definer set search_path = '' as $$
declare p public.partners; v_total numeric; v_id uuid;
begin
  select * into p from public.partners where user_id = p_partner and status = 'approved' for update;
  if p.user_id is null or p.pix_key_type is null then return; end if;
  if exists (select 1 from public.partner_payouts where partner_user_id = p_partner and status in ('processing', 'unknown')) then return; end if;

  select coalesce(sum(c.amount), 0) into v_total
    from public.partner_commissions c join public.payment_transactions t on t.id = c.payment_transaction_id
   where c.partner_user_id = p_partner and c.status = 'pending'
     and c.created_at <= now() - make_interval(days => p_hold_days) and t.status in ('received', 'confirmed');
  if v_total <= 0 then return; end if;
  if p_max is not null and v_total > p_max then
    payout_id := null; amount := v_total; over_limit := true; return next; return;
  end if;

  insert into public.partner_payouts (partner_user_id, amount, pix_key, pix_key_type)
  values (p_partner, v_total, p.pix_key, p.pix_key_type) returning id into v_id;
  update public.partner_commissions c set status = 'processing', payout_id = v_id
    from public.payment_transactions t
   where t.id = c.payment_transaction_id and c.partner_user_id = p_partner and c.status = 'pending'
     and c.created_at <= now() - make_interval(days => p_hold_days) and t.status in ('received', 'confirmed');
  payout_id := v_id; amount := v_total; over_limit := false; return next;
end $$;

-- Resultado da transferência: sent → comissões pagas; failed → voltam a pendentes;
-- unknown (sem resposta do Asaas) → ficam travadas até o superadmin conferir no Asaas.
create function public.finish_partner_payout(p_payout uuid, p_status text, p_transfer_id text default null, p_error text default null)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_status not in ('sent', 'failed', 'unknown') then raise exception 'status inválido'; end if;
  update public.partner_payouts set status = p_status, asaas_transfer_id = coalesce(p_transfer_id, asaas_transfer_id),
    error = left(p_error, 500), finished_at = case when p_status = 'unknown' then null else now() end
   where id = p_payout and status in ('processing', 'unknown');
  if not found then raise exception 'Repasse não encontrado ou já finalizado'; end if;
  if p_status = 'sent' then
    update public.partner_commissions set status = 'paid', paid_at = now() where payout_id = p_payout and status = 'processing';
  elsif p_status = 'failed' then
    update public.partner_commissions set status = 'pending', payout_id = null where payout_id = p_payout and status = 'processing';
  end if;
end $$;

do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('apply_partner', 'claim_partner_payout', 'finish_partner_payout')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
    if r.proname = 'apply_partner' then execute format('grant execute on function %s to authenticated', r.sig); end if;
  end loop;
end $$;
