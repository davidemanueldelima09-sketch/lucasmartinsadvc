-- =====================================================================
-- NEXORA — 0004 Segurança: RLS, RBAC e auditoria
-- Regra: nenhuma tabela sem RLS. Tabelas de tenant são acessíveis
-- apenas por membros ativos com a permissão da área.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Helper: políticas padrão de tenant por área de permissão
-- ---------------------------------------------------------------------
create or replace function public._apply_tenant_policies(p_table text, p_area text, p_audit boolean default true)
returns void
language plpgsql
as $$
begin
  execute format('alter table public.%I enable row level security', p_table);
  execute format(
    'create policy %I on public.%I for select to authenticated using (public.has_permission(organization_id, %L))',
    p_table || '_tenant_select', p_table, p_area || '.read');
  execute format(
    'create policy %I on public.%I for insert to authenticated with check (public.has_permission(organization_id, %L))',
    p_table || '_tenant_insert', p_table, p_area || '.write');
  execute format(
    'create policy %I on public.%I for update to authenticated using (public.has_permission(organization_id, %L)) with check (public.has_permission(organization_id, %L))',
    p_table || '_tenant_update', p_table, p_area || '.write', p_area || '.write');
  execute format(
    'create policy %I on public.%I for delete to authenticated using (public.has_permission(organization_id, %L))',
    p_table || '_tenant_delete', p_table, p_area || '.delete');
  execute format('revoke all on public.%I from anon', p_table);
  if p_audit then
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_row_change()',
      p_table || '_audit', p_table);
  end if;
end;
$$;

-- Tabelas de negócio
select public._apply_tenant_policies('campaigns', 'marketing');
select public._apply_tenant_policies('customers', 'crm');
select public._apply_tenant_policies('contacts', 'crm');
select public._apply_tenant_policies('interactions', 'crm', false);
select public._apply_tenant_policies('pipeline_stages', 'crm');
select public._apply_tenant_policies('opportunities', 'crm');
select public._apply_tenant_policies('suppliers', 'purchasing');
select public._apply_tenant_policies('product_categories', 'catalog');
select public._apply_tenant_policies('products', 'catalog');
select public._apply_tenant_policies('services', 'catalog');
select public._apply_tenant_policies('quotes', 'sales');
select public._apply_tenant_policies('quote_items', 'sales', false);
select public._apply_tenant_policies('orders', 'sales');
select public._apply_tenant_policies('order_items', 'sales', false);
select public._apply_tenant_policies('contracts', 'sales');
select public._apply_tenant_policies('financial_accounts', 'finance');
select public._apply_tenant_policies('financial_categories', 'finance');
select public._apply_tenant_policies('cost_centers', 'finance');
select public._apply_tenant_policies('financial_entries', 'finance');
select public._apply_tenant_policies('warehouses', 'inventory');
select public._apply_tenant_policies('stock_movements', 'inventory');
select public._apply_tenant_policies('inventory_counts', 'inventory');
select public._apply_tenant_policies('inventory_count_items', 'inventory', false);
select public._apply_tenant_policies('purchase_orders', 'purchasing');
select public._apply_tenant_policies('purchase_order_items', 'purchasing', false);
select public._apply_tenant_policies('bill_of_materials', 'production');
select public._apply_tenant_policies('production_orders', 'production');
select public._apply_tenant_policies('departments', 'people');
select public._apply_tenant_policies('employees', 'people');
select public._apply_tenant_policies('goals', 'people');
select public._apply_tenant_policies('tasks', 'tasks');
select public._apply_tenant_policies('service_orders', 'services');
select public._apply_tenant_policies('appointments', 'services');

drop function public._apply_tenant_policies(text, text, boolean);

-- ---------------------------------------------------------------------
-- Catálogo público (leitura para todos, escrita só service_role)
-- ---------------------------------------------------------------------
alter table public.segments enable row level security;
alter table public.modules enable row level security;
alter table public.segment_module_recommendations enable row level security;
alter table public.plans enable row level security;
alter table public.plan_features enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;

create policy segments_read on public.segments for select to anon, authenticated using (is_active);
create policy modules_read on public.modules for select to anon, authenticated using (is_active);
create policy smr_read on public.segment_module_recommendations for select to anon, authenticated using (true);
create policy plans_read on public.plans for select to anon, authenticated using (is_active and is_public);
create policy plan_features_read on public.plan_features for select to anon, authenticated using (true);
create policy permissions_read on public.permissions for select to authenticated using (true);
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);

-- ---------------------------------------------------------------------
-- Identidade e organizações
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid()
  or exists (
    select 1 from public.organization_members a
    join public.organization_members b on b.organization_id = a.organization_id
    where a.user_id = auth.uid() and a.status = 'active' and b.user_id = profiles.id
  )
);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

alter table public.organizations enable row level security;
create policy organizations_select on public.organizations for select to authenticated
  using (public.is_org_member(id));
create policy organizations_update on public.organizations for update to authenticated
  using (public.has_permission(id, 'settings.manage'))
  with check (public.has_permission(id, 'settings.manage'));
create trigger organizations_audit after update on public.organizations
  for each row execute function public.audit_row_change();

-- Campos sensíveis de organizations só mudam pelo servidor
create or replace function public.protect_organization_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.status is distinct from old.status
       or new.created_by is distinct from old.created_by
       or new.slug is distinct from old.slug then
      raise exception 'Campo protegido' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger organizations_protect before update on public.organizations
  for each row execute function public.protect_organization_fields();

alter table public.organization_members enable row level security;
create policy members_select on public.organization_members for select to authenticated
  using (public.is_org_member(organization_id));
create policy members_update on public.organization_members for update to authenticated
  using (public.has_permission(organization_id, 'members.manage'))
  with check (public.has_permission(organization_id, 'members.manage'));
create policy members_delete on public.organization_members for delete to authenticated
  using (public.has_permission(organization_id, 'members.manage') or user_id = auth.uid());

-- Proteção contra escalada de privilégio entre membros
create or replace function public.guard_member_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_role public.org_role;
  v_owner_count int;
begin
  if current_user not in ('authenticated', 'anon') then
    return coalesce(new, old);
  end if;

  v_actor_role := public.org_role_of(coalesce(new.organization_id, old.organization_id));

  if tg_op = 'UPDATE' then
    if new.user_id is distinct from old.user_id or new.organization_id is distinct from old.organization_id then
      raise exception 'Operação inválida' using errcode = '42501';
    end if;
    if (old.role = 'owner' or new.role = 'owner') and v_actor_role is distinct from 'owner' then
      raise exception 'Apenas o proprietário pode alterar proprietários' using errcode = '42501';
    end if;
    if old.user_id = auth.uid() and new.role is distinct from old.role then
      raise exception 'Você não pode alterar o próprio papel' using errcode = '42501';
    end if;
  end if;

  if tg_op = 'DELETE' and old.role = 'owner' then
    select count(*) into v_owner_count from public.organization_members
      where organization_id = old.organization_id and role = 'owner' and status = 'active';
    if v_owner_count <= 1 then
      raise exception 'A organização precisa de ao menos um proprietário' using errcode = '42501';
    end if;
    if v_actor_role is distinct from 'owner' then
      raise exception 'Apenas o proprietário pode remover proprietários' using errcode = '42501';
    end if;
  end if;

  return coalesce(new, old);
end;
$$;
create trigger organization_members_guard before update or delete on public.organization_members
  for each row execute function public.guard_member_changes();
create trigger organization_members_audit after insert or update or delete on public.organization_members
  for each row execute function public.audit_row_change();

alter table public.organization_settings enable row level security;
create policy org_settings_select on public.organization_settings for select to authenticated
  using (public.is_org_member(organization_id));
create policy org_settings_update on public.organization_settings for update to authenticated
  using (public.has_permission(organization_id, 'settings.manage'))
  with check (public.has_permission(organization_id, 'settings.manage'));
create trigger organization_settings_audit after update on public.organization_settings
  for each row execute function public.audit_row_change();

alter table public.organization_domains enable row level security;
create policy org_domains_select on public.organization_domains for select to authenticated
  using (public.is_org_member(organization_id));
create policy org_domains_insert on public.organization_domains for insert to authenticated
  with check (public.has_permission(organization_id, 'settings.manage') and verified_at is null);
create policy org_domains_delete on public.organization_domains for delete to authenticated
  using (public.has_permission(organization_id, 'settings.manage'));

alter table public.invitations enable row level security;
create policy invitations_select on public.invitations for select to authenticated
  using (public.has_permission(organization_id, 'members.manage'));
create policy invitations_insert on public.invitations for insert to authenticated
  with check (public.has_permission(organization_id, 'members.manage') and invited_by = auth.uid());
create policy invitations_update on public.invitations for update to authenticated
  using (public.has_permission(organization_id, 'members.manage'))
  with check (public.has_permission(organization_id, 'members.manage'));

-- Módulos: leitura por membros; escrita apenas via RPC set_organization_modules
alter table public.organization_modules enable row level security;
create policy org_modules_select on public.organization_modules for select to authenticated
  using (public.is_org_member(organization_id));

-- ---------------------------------------------------------------------
-- Auditoria, notificações e infraestrutura
-- ---------------------------------------------------------------------
alter table public.audit_logs enable row level security;
create policy audit_select on public.audit_logs for select to authenticated
  using (public.has_permission(organization_id, 'audit.read'));

alter table public.notifications enable row level security;
create policy notifications_select on public.notifications for select to authenticated
  using (public.is_org_member(organization_id) and (user_id is null or user_id = auth.uid()));

alter table public.notification_reads enable row level security;
create policy notification_reads_select on public.notification_reads for select to authenticated
  using (user_id = auth.uid());
create policy notification_reads_insert on public.notification_reads for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.notifications n where n.id = notification_id
                and public.is_org_member(n.organization_id) and (n.user_id is null or n.user_id = auth.uid()))
  );

alter table public.rate_limits enable row level security;          -- sem políticas: só service_role
alter table public.contact_requests enable row level security;     -- sem políticas: só service_role
alter table public.document_sequences enable row level security;   -- sem políticas
alter table public.coupons enable row level security;              -- sem políticas: validação no servidor
alter table public.asaas_webhook_events enable row level security; -- sem políticas: só webhook (service_role)

-- ---------------------------------------------------------------------
-- Billing: leitura para quem tem billing.read; escrita só service_role
-- ---------------------------------------------------------------------
alter table public.subscriptions enable row level security;
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (public.is_org_member(organization_id));

alter table public.payment_transactions enable row level security;
create policy payment_transactions_select on public.payment_transactions for select to authenticated
  using (public.has_permission(organization_id, 'billing.read'));

alter table public.invoices enable row level security;
create policy invoices_select on public.invoices for select to authenticated
  using (public.has_permission(organization_id, 'billing.read'));

-- ---------------------------------------------------------------------
-- IA: conversas privadas por usuário dentro da organização
-- ---------------------------------------------------------------------
alter table public.ai_conversations enable row level security;
create policy ai_conv_select on public.ai_conversations for select to authenticated
  using (user_id = auth.uid() and public.has_permission(organization_id, 'ai.use'));
create policy ai_conv_insert on public.ai_conversations for insert to authenticated
  with check (user_id = auth.uid() and public.has_permission(organization_id, 'ai.use'));
create policy ai_conv_update on public.ai_conversations for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ai_conv_delete on public.ai_conversations for delete to authenticated
  using (user_id = auth.uid());

alter table public.ai_messages enable row level security;
create policy ai_msg_select on public.ai_messages for select to authenticated
  using (exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()));

alter table public.ai_usage enable row level security;
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (user_id = auth.uid() or public.has_permission(organization_id, 'billing.read'));

-- ---------------------------------------------------------------------
-- Privilégios: anon não acessa tabelas de tenant/billing/IA
-- ---------------------------------------------------------------------
revoke all on public.profiles, public.organizations, public.organization_members,
  public.organization_settings, public.organization_domains, public.invitations,
  public.organization_modules, public.audit_logs, public.notifications, public.notification_reads,
  public.rate_limits, public.contact_requests, public.document_sequences, public.coupons,
  public.asaas_webhook_events, public.subscriptions, public.payment_transactions,
  public.invoices, public.ai_conversations, public.ai_messages, public.ai_usage,
  public.stock_levels, public.product_stock
from anon;
