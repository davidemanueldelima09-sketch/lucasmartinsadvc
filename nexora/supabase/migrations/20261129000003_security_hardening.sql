-- NEXORA — endurecimento de segurança (29/11/2026)
-- 1) Assinatura vencida = somente leitura, aplicado NO BANCO (não dá para burlar pela API).
-- 2) Módulos fora do plano/desativados não aceitam escrita, mesmo chamando a API direto.
-- 3) Avaliação gratuita uma vez por pessoa e por CPF/CNPJ; empresa só com aceite dos Termos registrado.
-- 4) Verificação em duas etapas respeitada também nas políticas do banco.
-- 5) Funções SECURITY DEFINER: EXECUTE só para quem precisa (anon não executa nada).

-- Pode operar (escrever)? Trial válido, ativa, em atraso até 7 dias, ou aguardando pagamento ainda dentro do trial.
create or replace function public.org_can_write(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.organization_id = org
      and (
        s.status = 'active'
        or (s.status = 'trialing' and s.trial_ends_at > now())
        or (s.status = 'pending' and s.trial_ends_at > now())
        or (s.status = 'past_due' and coalesce(s.current_period_end, now()) > now() - interval '7 days')
      )
  );
$$;

-- Sessão cumpre a verificação em duas etapas? (sem fator ativo = ok; com fator = precisa aal2)
create or replace function public.mfa_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
      or coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

create or replace function public.is_org_member(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_ok() and exists (
    select 1 from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.organization_id = org
      and m.user_id = auth.uid()
      and m.status = 'active'
      and o.status <> 'canceled'
  );
$$;

create or replace function public.has_permission(org uuid, perm text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_area text := split_part(perm, '.', 1);
  v_action text := split_part(perm, '.', 2);
  v_min_rank int;
begin
  if not exists (
    select 1
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    join public.role_permissions rp on rp.role = m.role
    where m.organization_id = org and m.user_id = auth.uid()
      and m.status = 'active' and o.status = 'active' and rp.permission_key = perm
  ) then
    return false;
  end if;

  -- Quem ativou a verificação em duas etapas só acessa com sessão verificada (aal2), mesmo pela API.
  if not public.mfa_ok() then
    return false;
  end if;

  -- Leitura, cobrança, configurações e auditoria seguem liberadas (para pagar, exportar e excluir dados).
  if v_action not in ('write', 'delete') and perm <> 'members.manage' then
    return true;
  end if;

  if not public.org_can_write(org) then
    return false;
  end if;

  -- Área ligada a um módulo: precisa estar ativo e incluído no plano vigente.
  select min_plan_rank into v_min_rank from public.modules where key = v_area and not is_core;
  if found then
    if not public.org_has_module(org, v_area) or v_min_rank > public.org_plan_rank(org) then
      return false;
    end if;
  end if;
  return true;
end;
$$;

create or replace function public.create_organization(
  p_name text,
  p_slug text,
  p_segment_code text,
  p_document text default null,
  p_module_keys text[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_segment uuid;
  v_plan public.plans;
  v_count int;
  v_doc text := nullif(regexp_replace(coalesce(p_document, ''), '\D', '', 'g'), '');
  v_trial boolean := true;
begin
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
  if v_doc is not null and exists (select 1 from public.organizations where document = v_doc) then v_trial := false; end if;

  select id into v_segment from public.segments where code = p_segment_code and is_active;
  if v_segment is null then
    raise exception 'Segmento inválido' using errcode = '22023';
  end if;

  -- Trial no plano "pro" (rank 2): o cliente experimenta antes de contratar.
  select * into v_plan from public.plans where code = 'pro' and is_active;
  if v_plan.id is null then
    raise exception 'Plano de avaliação indisponível' using errcode = 'P0002';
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
    values (v_org, v_plan.id, 'monthly', 'expired', v_plan.price_monthly, now(), now(), now());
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
               else 'A avaliação gratuita já foi usada nesta conta ou neste CPF/CNPJ. Contrate um plano para começar a usar esta empresa.' end,
          '/app/configuracoes/assinatura');

  return v_org;
end;
$$;

-- Privilégios: ninguém anônimo executa funções; autenticados só as necessárias.
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and p.proname <> 'rls_auto_enable'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
    if r.proname = any (array[
      -- usadas pelas políticas de RLS
      'has_permission', 'is_org_member', 'is_superadmin', 'mfa_ok', 'org_role_of', 'org_has_module', 'org_plan_rank', 'org_can_write',
      -- chamadas pelo app com a sessão do usuário (validam permissão internamente)
      'create_organization', 'complete_onboarding', 'set_organization_modules', 'accept_invitation', 'delete_organization',
      'confirm_order', 'cancel_order', 'convert_quote_to_order', 'receive_purchase_order', 'complete_production_order',
      'settle_financial_entry', 'transfer_stock', 'apply_inventory_count',
      'dashboard_summary', 'monthly_cashflow', 'dre_report', 'top_products', 'top_customers', 'expense_by_category'
    ]) then
      execute format('grant execute on function %s to authenticated', r.sig);
    end if;
  end loop;
end $$;

-- Funções criadas no futuro também nascem fechadas
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;
