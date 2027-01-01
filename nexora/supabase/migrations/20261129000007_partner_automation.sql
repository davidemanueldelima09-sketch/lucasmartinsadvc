-- NEXORA — Programa de parceiros 100% automático (pedido do dono, 29/11/2026)
-- 1) Cadastro de parceiro aprovado na hora (quem foi encerrado/recusado volta para análise manual).
-- 2) Troca de chave PIX: repasse para essa chave só 7 dias depois (protege contra conta invadida).
-- 3) Validação automática de transferências pelo Asaas: só aprova PIX criado pelo próprio sistema, uma vez.

alter table public.partners add column pix_changed_at timestamptz not null default now();
alter table public.partner_payouts add column validated_at timestamptz;

create or replace function public.apply_partner(p_name text, p_document text, p_pix text, p_pix_type text, p_phone text default null)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_doc text := regexp_replace(coalesce(p_document, ''), '\D', '', 'g');
begin
  if auth.uid() is null then raise exception 'Não autenticado' using errcode = '28000'; end if;
  if not exists (select 1 from public.legal_acceptances where user_id = auth.uid() and document = 'terms') then
    raise exception 'Aceite os Termos de uso para continuar' using errcode = '22023';
  end if;
  if p_pix_type not in ('CPF', 'CNPJ', 'EMAIL', 'PHONE', 'EVP') then raise exception 'Tipo de chave PIX inválido' using errcode = '22023'; end if;
  insert into public.partners (user_id, name, document, pix_key, pix_key_type, phone, status, decided_at)
  values (auth.uid(), trim(p_name), v_doc, trim(p_pix), p_pix_type, nullif(trim(coalesce(p_phone, '')), ''), 'approved', now())
  on conflict (user_id) do update set name = excluded.name, document = excluded.document, pix_key = excluded.pix_key,
    pix_key_type = excluded.pix_key_type, phone = excluded.phone,
    pix_changed_at = case when public.partners.pix_key is distinct from excluded.pix_key then now() else public.partners.pix_changed_at end,
    -- recusado/encerrado pelo superadmin: só volta com análise manual
    status = case when public.partners.status = 'rejected' then 'pending' else public.partners.status end;
end $$;

create or replace function public.claim_partner_payout(p_partner uuid, p_hold_days int, p_max numeric)
returns table (payout_id uuid, amount numeric, over_limit boolean)
language plpgsql volatile security definer set search_path = '' as $$
declare p public.partners; v_total numeric; v_id uuid;
begin
  select * into p from public.partners where user_id = p_partner and status = 'approved' for update;
  if p.user_id is null or p.pix_key_type is null then return; end if;
  if p.pix_changed_at > now() - interval '7 days' then return; end if; -- chave PIX nova: espera 7 dias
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

-- Chamado pelo webhook de validação do Asaas. Aprova só um repasse do sistema ainda não validado,
-- com o mesmo id de transferência (ou, se o id ainda não foi gravado, mesmo valor e chave, criado há < 15 min).
create or replace function public.validate_partner_transfer(p_transfer_id text, p_value numeric, p_pix_key text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid; v_tid text := nullif(trim(coalesce(p_transfer_id, '')), '');
begin
  select id into v_id from public.partner_payouts
   where validated_at is null and status in ('processing', 'sent', 'unknown')
     and ((v_tid is not null and asaas_transfer_id = v_tid)
          or (asaas_transfer_id is null and amount = p_value and lower(pix_key) = lower(coalesce(p_pix_key, '')) and created_at > now() - interval '15 minutes'))
   order by created_at desc limit 1 for update;
  if v_id is null then return false; end if;
  update public.partner_payouts set validated_at = now(), asaas_transfer_id = coalesce(asaas_transfer_id, v_tid) where id = v_id;
  return true;
end $$;

do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('apply_partner', 'claim_partner_payout', 'validate_partner_transfer')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
    if r.proname = 'apply_partner' then execute format('grant execute on function %s to authenticated', r.sig); end if;
  end loop;
end $$;
