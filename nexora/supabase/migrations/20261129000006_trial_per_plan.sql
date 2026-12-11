-- NEXORA — Teste grátis por plano e opção "assinar agora" (29/11/2026, decisão do dono)
-- Start 7 dias · Pro 3 dias · Business 1 dia. O cliente escolhe: testar o plano ou assinar já.
-- Assinar já: a empresa nasce "aguardando pagamento" e o painel só abre com o pagamento confirmado.
-- Fim do teste sem pagamento: painel bloqueado (a tela é tratada no app; o banco já impede gravação).

update public.plans set trial_days = case code when 'start' then 7 when 'pro' then 3 when 'business' then 1 else trial_days end;

drop function public.create_organization(text, text, text, text, text[]);
create function public.create_organization(p_name text, p_slug text, p_segment_code text, p_document text default null, p_module_keys text[] default '{}', p_plan_code text default 'pro', p_start text default 'trial')
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_segment uuid;
  v_plan public.plans;
  v_count int;
  v_doc text := nullif(regexp_replace(coalesce(p_document, ''), '\D', '', 'g'), '');
  v_trial boolean := true;
begin
  if p_start not in ('trial', 'subscribe') then raise exception 'Opção inválida' using errcode = '22023'; end if;
  if v_user is null then
    raise exception 'Não autenticado' using errcode = '28000';
  end if;

  select count(*) into v_count from public.organizations where created_by = v_user and created_at > now() - interval '1 day';
  if v_count >= 5 then
    raise exception 'Limite diário de criação de empresas atingido' using errcode = '54000';
  end if;

  -- Sem aceite registrado dos Termos não há empresa (fecha o atalho de criar conta direto pela API)
  if not exists (select 1 from public.legal_acceptances where user_id = v_user and document = 'terms') then
    raise exception 'Aceite os Termos de uso e a Política de privacidade para continuar' using errcode = '22023';
  end if;

  -- Limite total de empresas criadas por pessoa (evita fazendas de contas)
  select count(*) into v_count from public.organizations where created_by = v_user;
  if v_count >= 20 then
    raise exception 'Limite de empresas por usuário atingido. Fale com o suporte.' using errcode = '54000';
  end if;

  -- Avaliação gratuita: uma vez por pessoa e por CPF/CNPJ. Empresas adicionais começam sem avaliação.
  if v_count > 0 then v_trial := false; end if;
  if p_start = 'subscribe' then v_trial := false; end if;
  if v_doc is not null and exists (select 1 from public.organizations where document = v_doc) then v_trial := false; end if;

  select id into v_segment from public.segments where code = p_segment_code and is_active;
  if v_segment is null then
    raise exception 'Segmento inválido' using errcode = '22023';
  end if;

  -- Plano escolhido pelo cliente (avaliação com a duração do plano, ou assinatura direta)
  select * into v_plan from public.plans where code = coalesce(p_plan_code, 'pro') and is_active;
  if v_plan.id is null then
    raise exception 'Plano indisponível' using errcode = 'P0002';
  end if;

  insert into public.organizations (name, slug, document, segment_id, created_by)
  values (trim(p_name), lower(trim(p_slug)), v_doc, v_segment, v_user)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role) values (v_org, v_user, 'owner');
  insert into public.organization_settings (organization_id) values (v_org);

  if v_trial then
    insert into public.subscriptions (organization_id, plan_id, cycle, status, price, trial_ends_at, current_period_start, current_period_end)
    values (v_org, v_plan.id, 'monthly', 'trialing', v_plan.price_monthly,
            now() + make_interval(days => v_plan.trial_days), now(), now() + make_interval(days => v_plan.trial_days));
  else
    insert into public.subscriptions (organization_id, plan_id, cycle, status, price, trial_ends_at, current_period_start, current_period_end)
    -- Assinar agora (ou avaliação já usada): sem acesso ao painel até o pagamento ser confirmado
    values (v_org, v_plan.id, 'monthly', case when p_start = 'subscribe' then 'pending' else 'expired' end, v_plan.price_monthly, now(), now(), now());
  end if;

  -- Módulos: núcleo + essenciais do segmento sempre; demais só se escolhidos e permitidos pelo plano
  insert into public.organization_modules (organization_id, module_id, source, enabled_by)
  select v_org, m.id,
         case when m.is_core then 'essential'
              else coalesce(r.level::text, 'custom') end,
         v_user
  from public.modules m
  left join public.segment_module_recommendations r on r.module_id = m.id and r.segment_id = v_segment
  where m.is_active
    and m.min_plan_rank <= v_plan.rank
    and (m.is_core or r.level = 'essential' or m.key = any(p_module_keys));

  -- Dados iniciais operacionais
  insert into public.warehouses (organization_id, name, is_default) values (v_org, 'Depósito principal', true);
  insert into public.financial_accounts (organization_id, name, kind) values (v_org, 'Caixa', 'cash'), (v_org, 'Conta corrente', 'bank');
  insert into public.financial_categories (organization_id, name, type, dre_group) values
    (v_org, 'Vendas de produtos', 'income', 'gross_revenue'),
    (v_org, 'Prestação de serviços', 'income', 'gross_revenue'),
    (v_org, 'Receitas financeiras', 'income', 'financial_result'),
    (v_org, 'Impostos sobre vendas', 'expense', 'deductions'),
    (v_org, 'Custo das mercadorias', 'expense', 'cogs'),
    (v_org, 'Salários e encargos', 'expense', 'administrative_expense'),
    (v_org, 'Aluguel', 'expense', 'administrative_expense'),
    (v_org, 'Marketing', 'expense', 'operating_expense'),
    (v_org, 'Fornecedores', 'expense', 'operating_expense'),
    (v_org, 'Tarifas bancárias', 'expense', 'financial_result'),
    (v_org, 'Impostos e taxas', 'expense', 'taxes');
  insert into public.pipeline_stages (organization_id, name, position, probability, kind) values
    (v_org, 'Prospecção', 0, 10, 'open'),
    (v_org, 'Qualificação', 1, 25, 'open'),
    (v_org, 'Proposta', 2, 50, 'open'),
    (v_org, 'Negociação', 3, 75, 'open'),
    (v_org, 'Ganho', 4, 100, 'won'),
    (v_org, 'Perdido', 5, 0, 'lost');

  update public.profiles set last_organization_id = v_org where id = v_user;

  insert into public.notifications (organization_id, user_id, kind, title, body, href)
  values (v_org, v_user, 'success', 'Bem-vindo ao NEXORA',
          case when v_trial
               then format('Seu período de avaliação do plano %s vai até %s.', v_plan.name, to_char(now() + make_interval(days => v_plan.trial_days), 'DD/MM/YYYY'))
               when p_start = 'subscribe' then format('Assim que o pagamento do plano %s for confirmado, o painel é liberado.', v_plan.name)
               else 'A avaliação gratuita já foi usada nesta conta ou neste CPF/CNPJ. Contrate um plano para começar a usar esta empresa.' end,
          '/app/configuracoes/assinatura');

  return v_org;
end;
$function$;

revoke all on function public.create_organization(text, text, text, text, text[], text, text) from public, anon;
grant execute on function public.create_organization(text, text, text, text, text[], text, text) to authenticated, service_role;

-- Indicação: +7 dias sobre o teste do plano escolhido (antes: +16)
create or replace function public.attach_referral(p_org uuid, p_code text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare c public.referral_codes; v_creator uuid;
begin
  select * into c from public.referral_codes where code = lower(trim(p_code));
  if c.id is null then return false; end if;
  select created_by into v_creator from public.organizations where id = p_org;
  if v_creator is null or v_creator = c.owner_user_id or c.organization_id = p_org then return false; end if;
  if c.kind = 'customer' and exists (select 1 from public.organization_members where organization_id = c.organization_id and user_id = v_creator) then
    return false;
  end if;
  if c.kind = 'partner' and not exists (select 1 from public.partners where user_id = c.owner_user_id and status = 'approved') then
    return false;
  end if;
  if exists (select 1 from public.referrals where referred_org_id = p_org) then return false; end if;
  -- Vale para empresa em avaliação ou aguardando o primeiro pagamento (quem assina direto também gera indicação)
  if not exists (select 1 from public.subscriptions where organization_id = p_org and status in ('trialing', 'pending') and asaas_subscription_id is null) then return false; end if;
  insert into public.referrals (code_id, referred_org_id) values (c.id, p_org);
  update public.subscriptions
     set trial_ends_at = trial_ends_at + interval '7 days', current_period_end = current_period_end + interval '7 days'
   where organization_id = p_org and status = 'trialing';
  return true;
end $$;
revoke all on function public.attach_referral(uuid, text) from public, anon, authenticated;
grant execute on function public.attach_referral(uuid, text) to service_role;

-- Repasse já enviado que o Asaas cancelou/recusou depois (ex.: transferência não autorizada no app):
-- comissões voltam a pendentes para o próximo repasse.
create or replace function public.reopen_partner_payout(p_payout uuid, p_reason text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.partner_payouts set status = 'failed', error = left(p_reason, 500), finished_at = now()
   where id = p_payout and status = 'sent';
  if not found then return; end if;
  update public.partner_commissions set status = 'pending', payout_id = null, paid_at = null
   where payout_id = p_payout and status = 'paid';
end $$;
revoke all on function public.reopen_partner_payout(uuid, text) from public, anon, authenticated;
grant execute on function public.reopen_partner_payout(uuid, text) to service_role;
