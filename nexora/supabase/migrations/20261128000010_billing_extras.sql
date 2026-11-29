-- =====================================================================
-- NEXORA — 0010 Billing extras
-- Resgate atômico de cupons e expiração de assinaturas (rodar via cron).
-- =====================================================================

-- Resgata um cupom de forma atômica (evita ultrapassar max_redemptions em concorrência).
create or replace function public.redeem_coupon(p_code text)
returns public.coupons
language plpgsql
security definer
set search_path = ''
as $$
declare v public.coupons;
begin
  update public.coupons
     set redemptions = redemptions + 1
   where code = upper(trim(p_code))
     and is_active
     and (valid_until is null or valid_until > now())
     and (max_redemptions is null or redemptions < max_redemptions)
  returning * into v;
  if v.id is null then
    raise exception 'Cupom inválido ou esgotado' using errcode = 'P0002';
  end if;
  return v;
end;
$$;
revoke all on function public.redeem_coupon(text) from public, anon, authenticated;
grant execute on function public.redeem_coupon(text) to service_role;

-- Encerra assinaturas canceladas ao fim do período e avaliações vencidas.
-- Agendar diariamente (pg_cron no Supabase ou Vercel Cron → rota protegida).
create or replace function public.expire_subscriptions()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare n1 int; n2 int;
begin
  update public.subscriptions
     set status = 'canceled', canceled_at = coalesce(canceled_at, now())
   where cancel_at_period_end and status in ('active','past_due') and current_period_end < now();
  get diagnostics n1 = row_count;
  update public.subscriptions
     set status = 'expired'
   where status = 'trialing' and trial_ends_at < now() - interval '3 days' and asaas_subscription_id is null;
  get diagnostics n2 = row_count;
  return n1 + n2;
end;
$$;
revoke all on function public.expire_subscriptions() from public, anon, authenticated;
grant execute on function public.expire_subscriptions() to service_role;

create index if not exists asaas_webhook_events_received_idx on public.asaas_webhook_events (received_at desc);
create index if not exists payment_transactions_subscription_idx on public.payment_transactions (subscription_id);
