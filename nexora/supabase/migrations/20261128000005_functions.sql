-- =====================================================================
-- NEXORA — 0005 Regras de negócio (RPCs transacionais)
-- Funções SECURITY DEFINER sempre validam: auth.uid(), associação à
-- organização e permissão explícita. search_path vazio em todas.
-- =====================================================================

create or replace function public._require_permission(p_org uuid, p_perm text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Não autenticado' using errcode = '28000';
  end if;
  if not public.has_permission(p_org, p_perm) then
    raise exception 'Permissão negada: %', p_perm using errcode = '42501';
  end if;
end;
$$;
revoke all on function public._require_permission(uuid, text) from public;

-- ---------------------------------------------------------------------
-- Totais de documentos (orçamentos e pedidos)
-- ---------------------------------------------------------------------
create or replace function public.recalc_document_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent uuid;
  v_org uuid;
begin
  v_org := coalesce(new.organization_id, old.organization_id);
  if tg_table_name = 'order_items' then
    v_parent := coalesce(new.order_id, old.order_id);
    update public.orders o set subtotal = coalesce((select sum(total) from public.order_items i where i.order_id = v_parent), 0)
      where o.id = v_parent and o.organization_id = v_org;
  elsif tg_table_name = 'quote_items' then
    v_parent := coalesce(new.quote_id, old.quote_id);
    update public.quotes q set subtotal = coalesce((select sum(total) from public.quote_items i where i.quote_id = v_parent), 0)
      where q.id = v_parent and q.organization_id = v_org;
  elsif tg_table_name = 'purchase_order_items' then
    v_parent := coalesce(new.purchase_order_id, old.purchase_order_id);
    update public.purchase_orders p set total = coalesce((select sum(total) from public.purchase_order_items i where i.purchase_order_id = v_parent), 0)
      where p.id = v_parent and p.organization_id = v_org;
  end if;
  return null;
end;
$$;
create trigger order_items_totals after insert or update or delete on public.order_items
  for each row execute function public.recalc_document_totals();
create trigger quote_items_totals after insert or update or delete on public.quote_items
  for each row execute function public.recalc_document_totals();
create trigger purchase_order_items_totals after insert or update or delete on public.purchase_order_items
  for each row execute function public.recalc_document_totals();

create or replace function public.apply_document_discount()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.total := greatest(new.subtotal - new.discount, 0);
  return new;
end;
$$;
create trigger orders_discount before insert or update on public.orders
  for each row execute function public.apply_document_discount();
create trigger quotes_discount before insert or update on public.quotes
  for each row execute function public.apply_document_discount();

-- Itens só podem ser alterados enquanto o documento está em rascunho
create or replace function public.lock_document_items()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_status text;
begin
  if tg_table_name = 'order_items' then
    select status into v_status from public.orders where id = coalesce(new.order_id, old.order_id);
    if v_status is not null and v_status <> 'draft' then
      raise exception 'Pedido não está em rascunho' using errcode = '55000';
    end if;
  elsif tg_table_name = 'quote_items' then
    select status into v_status from public.quotes where id = coalesce(new.quote_id, old.quote_id);
    if v_status is not null and v_status not in ('draft','sent') then
      raise exception 'Orçamento não pode mais ser editado' using errcode = '55000';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;
create trigger order_items_lock before insert or update or delete on public.order_items
  for each row execute function public.lock_document_items();
create trigger quote_items_lock before insert or update or delete on public.quote_items
  for each row execute function public.lock_document_items();

-- ---------------------------------------------------------------------
-- Onboarding: criar organização (transação única)
-- ---------------------------------------------------------------------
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
begin
  if v_user is null then
    raise exception 'Não autenticado' using errcode = '28000';
  end if;

  select count(*) into v_count from public.organizations where created_by = v_user and created_at > now() - interval '1 day';
  if v_count >= 5 then
    raise exception 'Limite diário de criação de empresas atingido' using errcode = '54000';
  end if;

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
  values (trim(p_name), lower(trim(p_slug)), nullif(regexp_replace(coalesce(p_document, ''), '\D', '', 'g'), ''), v_segment, v_user)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role) values (v_org, v_user, 'owner');
  insert into public.organization_settings (organization_id) values (v_org);

  insert into public.subscriptions (organization_id, plan_id, cycle, status, price, trial_ends_at, current_period_start, current_period_end)
  values (v_org, v_plan.id, 'monthly', 'trialing', v_plan.price_monthly,
          now() + make_interval(days => v_plan.trial_days), now(), now() + make_interval(days => v_plan.trial_days));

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
          format('Seu período de avaliação do plano %s vai até %s.', v_plan.name, to_char(now() + make_interval(days => v_plan.trial_days), 'DD/MM/YYYY')),
          '/app/configuracoes/assinatura');

  return v_org;
end;
$$;
revoke all on function public.create_organization(text, text, text, text, text[]) from public;
grant execute on function public.create_organization(text, text, text, text, text[]) to authenticated;

-- Plano vigente de uma organização (rank)
create or replace function public.org_plan_rank(p_org uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select p.rank from public.subscriptions s join public.plans p on p.id = s.plan_id
    where s.organization_id = p_org and s.status in ('trialing','pending','active','past_due')
    order by s.created_at desc limit 1
  ), 0);
$$;
revoke all on function public.org_plan_rank(uuid) from public;
grant execute on function public.org_plan_rank(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Módulos: revisão das escolhas da empresa (respeita plano)
-- ---------------------------------------------------------------------
create or replace function public.set_organization_modules(p_org uuid, p_module_keys text[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rank int;
  v_blocked text;
  v_count int;
begin
  perform public._require_permission(p_org, 'settings.manage');
  v_rank := public.org_plan_rank(p_org);

  select string_agg(m.name, ', ') into v_blocked
  from public.modules m
  where m.key = any(p_module_keys) and m.min_plan_rank > v_rank;
  if v_blocked is not null then
    raise exception 'Módulos não incluídos no seu plano: %', v_blocked using errcode = '42501';
  end if;

  -- desativa os não escolhidos (exceto núcleo)
  update public.organization_modules om set enabled = false
  from public.modules m
  where om.module_id = m.id and om.organization_id = p_org
    and not m.is_core and not (m.key = any(p_module_keys));

  insert into public.organization_modules (organization_id, module_id, enabled, source, enabled_by)
  select p_org, m.id, true, 'custom', auth.uid()
  from public.modules m
  where m.is_active and (m.is_core or m.key = any(p_module_keys))
  on conflict (organization_id, module_id) do update set enabled = true, enabled_at = now(), enabled_by = auth.uid();

  select count(*) into v_count from public.organization_modules where organization_id = p_org and enabled;

  insert into public.audit_logs (organization_id, actor_id, action, entity, summary)
  values (p_org, auth.uid(), 'settings', 'organization_modules', 'Módulos atualizados: ' || array_to_string(p_module_keys, ', '));
  return v_count;
end;
$$;
revoke all on function public.set_organization_modules(uuid, text[]) from public;
grant execute on function public.set_organization_modules(uuid, text[]) to authenticated;

create or replace function public.complete_onboarding(p_org uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._require_permission(p_org, 'settings.manage');
  update public.organizations set onboarding_completed_at = coalesce(onboarding_completed_at, now()) where id = p_org;
end;
$$;
revoke all on function public.complete_onboarding(uuid) from public;
grant execute on function public.complete_onboarding(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Convites
-- ---------------------------------------------------------------------
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
  v_email text;
begin
  if auth.uid() is null then raise exception 'Não autenticado' using errcode = '28000'; end if;
  select email into v_email from auth.users where id = auth.uid();
  select * into v_inv from public.invitations
    where token = p_token and accepted_at is null and revoked_at is null and expires_at > now()
    for update;
  if v_inv.id is null then raise exception 'Convite inválido ou expirado' using errcode = 'P0002'; end if;
  if lower(v_inv.email::text) <> lower(v_email) then
    raise exception 'Este convite pertence a outro e-mail' using errcode = '42501';
  end if;
  insert into public.organization_members (organization_id, user_id, role)
  values (v_inv.organization_id, auth.uid(), v_inv.role)
  on conflict (organization_id, user_id) do update set status = 'active';
  update public.invitations set accepted_at = now() where id = v_inv.id;
  update public.profiles set last_organization_id = v_inv.organization_id where id = auth.uid();
  return v_inv.organization_id;
end;
$$;
revoke all on function public.accept_invitation(text) from public;
grant execute on function public.accept_invitation(text) to authenticated;

-- ---------------------------------------------------------------------
-- Estoque
-- ---------------------------------------------------------------------
create or replace function public.default_warehouse(p_org uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.warehouses where organization_id = p_org order by is_default desc, created_at limit 1;
$$;
revoke all on function public.default_warehouse(uuid) from public;

create or replace function public.transfer_stock(p_org uuid, p_product uuid, p_from uuid, p_to uuid, p_quantity numeric, p_notes text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_transfer uuid := gen_random_uuid();
  v_available numeric;
begin
  perform public._require_permission(p_org, 'inventory.write');
  if p_quantity <= 0 then raise exception 'Quantidade inválida' using errcode = '22023'; end if;
  if p_from = p_to then raise exception 'Depósitos de origem e destino devem ser diferentes' using errcode = '22023'; end if;
  select coalesce(sum(quantity), 0) into v_available from public.stock_movements
    where organization_id = p_org and product_id = p_product and warehouse_id = p_from;
  if v_available < p_quantity then
    raise exception 'Saldo insuficiente no depósito de origem (disponível: %)', v_available using errcode = '23514';
  end if;
  insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity, reason, transfer_id, notes)
  values (p_org, p_product, p_from, 'out', -p_quantity, 'transfer', v_transfer, p_notes),
         (p_org, p_product, p_to, 'in', p_quantity, 'transfer', v_transfer, p_notes);
  return v_transfer;
end;
$$;
revoke all on function public.transfer_stock(uuid, uuid, uuid, uuid, numeric, text) from public;
grant execute on function public.transfer_stock(uuid, uuid, uuid, uuid, numeric, text) to authenticated;

create or replace function public.apply_inventory_count(p_org uuid, p_count uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ic public.inventory_counts;
  v_n int := 0;
  r record;
begin
  perform public._require_permission(p_org, 'inventory.write');
  select * into v_ic from public.inventory_counts where id = p_count and organization_id = p_org for update;
  if v_ic.id is null or v_ic.status <> 'open' then raise exception 'Inventário inválido' using errcode = 'P0002'; end if;
  for r in
    select i.product_id, i.counted_quantity,
           coalesce((select sum(m.quantity) from public.stock_movements m
                     where m.organization_id = p_org and m.product_id = i.product_id and m.warehouse_id = v_ic.warehouse_id), 0) as current_qty
    from public.inventory_count_items i where i.inventory_count_id = p_count and i.organization_id = p_org
  loop
    if r.counted_quantity <> r.current_qty then
      insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity, reason, notes)
      values (p_org, r.product_id, v_ic.warehouse_id, 'adjustment', r.counted_quantity - r.current_qty, 'inventory', 'Ajuste de inventário');
      v_n := v_n + 1;
    end if;
  end loop;
  update public.inventory_counts set status = 'applied', applied_at = now() where id = p_count;
  return v_n;
end;
$$;
revoke all on function public.apply_inventory_count(uuid, uuid) from public;
grant execute on function public.apply_inventory_count(uuid, uuid) to authenticated;

-- Alerta de estoque baixo ao cruzar o mínimo
create or replace function public.notify_low_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_qty numeric;
  v_prod public.products;
begin
  if new.quantity >= 0 then return null; end if;
  select * into v_prod from public.products where id = new.product_id;
  if not v_prod.track_stock or v_prod.min_stock <= 0 then return null; end if;
  if not coalesce((select low_stock_alerts from public.organization_settings where organization_id = new.organization_id), true) then
    return null;
  end if;
  select coalesce(sum(quantity), 0) into v_qty from public.stock_movements
    where organization_id = new.organization_id and product_id = new.product_id;
  if v_qty <= v_prod.min_stock and (v_qty - new.quantity) > v_prod.min_stock then
    insert into public.notifications (organization_id, kind, title, body, href)
    values (new.organization_id, 'warning', 'Estoque baixo: ' || v_prod.name,
            format('Saldo atual %s %s (mínimo %s).', trim(to_char(v_qty, 'FM999G999G990D###')), v_prod.unit, trim(to_char(v_prod.min_stock, 'FM999G999G990D###'))),
            '/app/estoque');
  end if;
  return null;
end;
$$;
create trigger stock_movements_low_stock after insert on public.stock_movements
  for each row execute function public.notify_low_stock();

-- ---------------------------------------------------------------------
-- Vendas
-- ---------------------------------------------------------------------
create or replace function public.confirm_order(p_org uuid, p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_wh uuid;
  v_cat uuid;
  v_items int;
begin
  perform public._require_permission(p_org, 'sales.write');
  select * into v_order from public.orders where id = p_order and organization_id = p_org for update;
  if v_order.id is null then raise exception 'Pedido não encontrado' using errcode = 'P0002'; end if;
  if v_order.status <> 'draft' then raise exception 'Somente pedidos em rascunho podem ser confirmados' using errcode = '55000'; end if;
  select count(*) into v_items from public.order_items where order_id = p_order;
  if v_items = 0 then raise exception 'Adicione itens antes de confirmar' using errcode = '22023'; end if;

  v_wh := coalesce(v_order.warehouse_id, public.default_warehouse(p_org));

  -- Congela custo e baixa estoque
  update public.order_items i set unit_cost = p.cost
  from public.products p where i.product_id = p.id and i.order_id = p_order;

  insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity, unit_cost, reason, order_id, notes)
  select p_org, i.product_id, v_wh, 'out', -i.quantity, p.cost, 'sale', p_order, 'Pedido #' || v_order.number
  from public.order_items i join public.products p on p.id = i.product_id
  where i.order_id = p_order and p.track_stock;

  -- Conta a receber
  select id into v_cat from public.financial_categories
    where organization_id = p_org and type = 'income' and dre_group = 'gross_revenue' order by created_at limit 1;
  insert into public.financial_entries (organization_id, type, status, description, amount, due_on, category_id, customer_id, order_id)
  values (p_org, 'income', 'pending', 'Pedido #' || v_order.number, v_order.total,
          coalesce(v_order.due_on, v_order.issued_on), v_cat, v_order.customer_id, p_order);

  update public.orders set status = 'confirmed', warehouse_id = v_wh where id = p_order;
  update public.customers set status = 'active' where id = v_order.customer_id and status = 'lead';
end;
$$;
revoke all on function public.confirm_order(uuid, uuid) from public;
grant execute on function public.confirm_order(uuid, uuid) to authenticated;

create or replace function public.cancel_order(p_org uuid, p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  perform public._require_permission(p_org, 'sales.write');
  select * into v_order from public.orders where id = p_order and organization_id = p_org for update;
  if v_order.id is null then raise exception 'Pedido não encontrado' using errcode = 'P0002'; end if;
  if v_order.status = 'canceled' then return; end if;
  if v_order.status in ('confirmed','fulfilled') then
    -- estorna estoque
    insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity, unit_cost, reason, order_id, notes)
    select organization_id, product_id, warehouse_id, 'in', -quantity, unit_cost, 'return', order_id, 'Estorno do pedido #' || v_order.number
    from public.stock_movements where order_id = p_order and reason = 'sale' and organization_id = p_org;
    -- cancela recebíveis em aberto
    update public.financial_entries set status = 'canceled'
      where order_id = p_order and organization_id = p_org and status = 'pending';
  end if;
  update public.orders set status = 'canceled' where id = p_order;
end;
$$;
revoke all on function public.cancel_order(uuid, uuid) from public;
grant execute on function public.cancel_order(uuid, uuid) to authenticated;

create or replace function public.convert_quote_to_order(p_org uuid, p_quote uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quote public.quotes;
  v_order uuid;
begin
  perform public._require_permission(p_org, 'sales.write');
  select * into v_quote from public.quotes where id = p_quote and organization_id = p_org for update;
  if v_quote.id is null then raise exception 'Orçamento não encontrado' using errcode = 'P0002'; end if;
  if v_quote.status in ('converted','rejected','expired') then
    raise exception 'Orçamento não pode ser convertido' using errcode = '55000';
  end if;
  insert into public.orders (organization_id, customer_id, quote_id, discount, notes)
  values (p_org, v_quote.customer_id, p_quote, v_quote.discount, v_quote.notes)
  returning id into v_order;
  insert into public.order_items (organization_id, order_id, product_id, service_id, description, quantity, unit_price)
  select p_org, v_order, product_id, service_id, description, quantity, unit_price
  from public.quote_items where quote_id = p_quote;
  update public.quotes set status = 'converted' where id = p_quote;
  return v_order;
end;
$$;
revoke all on function public.convert_quote_to_order(uuid, uuid) from public;
grant execute on function public.convert_quote_to_order(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Compras
-- ---------------------------------------------------------------------
create or replace function public.receive_purchase_order(p_org uuid, p_po uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_po public.purchase_orders;
  v_wh uuid;
  v_cat uuid;
begin
  perform public._require_permission(p_org, 'purchasing.write');
  select * into v_po from public.purchase_orders where id = p_po and organization_id = p_org for update;
  if v_po.id is null then raise exception 'Pedido de compra não encontrado' using errcode = 'P0002'; end if;
  if v_po.status in ('received','canceled') then raise exception 'Pedido de compra já finalizado' using errcode = '55000'; end if;
  if not exists (select 1 from public.purchase_order_items where purchase_order_id = p_po) then
    raise exception 'Pedido de compra sem itens' using errcode = '22023';
  end if;
  v_wh := coalesce(v_po.warehouse_id, public.default_warehouse(p_org));

  insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity, unit_cost, reason, purchase_order_id, notes)
  select p_org, i.product_id, v_wh, 'in', i.quantity, i.unit_cost, 'purchase', p_po, 'Compra #' || v_po.number
  from public.purchase_order_items i join public.products p on p.id = i.product_id
  where i.purchase_order_id = p_po and p.track_stock;

  update public.products p set cost = i.unit_cost
  from public.purchase_order_items i
  where i.purchase_order_id = p_po and i.product_id = p.id and p.organization_id = p_org;

  select id into v_cat from public.financial_categories
    where organization_id = p_org and type = 'expense' and dre_group = 'cogs' order by created_at limit 1;
  insert into public.financial_entries (organization_id, type, status, description, amount, due_on, category_id, supplier_id, purchase_order_id)
  values (p_org, 'expense', 'pending', 'Compra #' || v_po.number, v_po.total, coalesce(v_po.expected_on, current_date) + 30, v_cat, v_po.supplier_id, p_po);

  update public.purchase_orders set status = 'received', received_on = current_date, warehouse_id = v_wh where id = p_po;
end;
$$;
revoke all on function public.receive_purchase_order(uuid, uuid) from public;
grant execute on function public.receive_purchase_order(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Produção
-- ---------------------------------------------------------------------
create or replace function public.complete_production_order(p_org uuid, p_id uuid)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_po public.production_orders;
  v_cost numeric := 0;
  r record;
  v_available numeric;
begin
  perform public._require_permission(p_org, 'production.write');
  select * into v_po from public.production_orders where id = p_id and organization_id = p_org for update;
  if v_po.id is null then raise exception 'Ordem de produção não encontrada' using errcode = 'P0002'; end if;
  if v_po.status in ('done','canceled') then raise exception 'Ordem já finalizada' using errcode = '55000'; end if;
  if not exists (select 1 from public.bill_of_materials where product_id = v_po.product_id and organization_id = p_org) then
    raise exception 'Produto sem ficha técnica cadastrada' using errcode = '22023';
  end if;

  for r in
    select b.component_id, b.quantity * v_po.quantity as needed, p.cost, p.name, p.track_stock
    from public.bill_of_materials b join public.products p on p.id = b.component_id
    where b.product_id = v_po.product_id and b.organization_id = p_org
  loop
    if r.track_stock then
      select coalesce(sum(quantity), 0) into v_available from public.stock_movements
        where organization_id = p_org and product_id = r.component_id and warehouse_id = v_po.warehouse_id;
      if v_available < r.needed then
        raise exception 'Matéria-prima insuficiente: % (necessário %, disponível %)', r.name, r.needed, v_available using errcode = '23514';
      end if;
      insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity, unit_cost, reason, production_order_id, notes)
      values (p_org, r.component_id, v_po.warehouse_id, 'out', -r.needed, r.cost, 'production', p_id, 'OP #' || v_po.number);
    end if;
    v_cost := v_cost + r.needed * r.cost;
  end loop;

  insert into public.stock_movements (organization_id, product_id, warehouse_id, type, quantity, unit_cost, reason, production_order_id, notes)
  values (p_org, v_po.product_id, v_po.warehouse_id, 'in', v_po.quantity, round(v_cost / v_po.quantity, 2), 'production', p_id, 'OP #' || v_po.number);

  update public.products set cost = round(v_cost / v_po.quantity, 2) where id = v_po.product_id and organization_id = p_org;
  update public.production_orders set status = 'done', finished_at = now(), started_at = coalesce(started_at, now()), total_cost = round(v_cost, 2) where id = p_id;
  return round(v_cost, 2);
end;
$$;
revoke all on function public.complete_production_order(uuid, uuid) from public;
grant execute on function public.complete_production_order(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Financeiro
-- ---------------------------------------------------------------------
create or replace function public.settle_financial_entry(p_org uuid, p_entry uuid, p_paid_on date default current_date, p_account uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._require_permission(p_org, 'finance.write');
  update public.financial_entries
     set status = 'paid', paid_on = coalesce(p_paid_on, current_date), account_id = coalesce(p_account, account_id)
   where id = p_entry and organization_id = p_org and status = 'pending';
  if not found then raise exception 'Lançamento não encontrado ou já liquidado' using errcode = 'P0002'; end if;
end;
$$;
revoke all on function public.settle_financial_entry(uuid, uuid, date, uuid) from public;
grant execute on function public.settle_financial_entry(uuid, uuid, date, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Relatórios (SECURITY INVOKER → RLS do usuário aplicada)
-- ---------------------------------------------------------------------
create or replace function public.dashboard_summary(p_org uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select date_trunc('month', current_date)::date as m_start,
           (date_trunc('month', current_date) - interval '1 month')::date as pm_start
  ),
  fe as (select * from public.financial_entries where organization_id = p_org and status <> 'canceled')
  select jsonb_build_object(
    'revenue_month', coalesce((select sum(amount) from fe, bounds where type = 'income' and status = 'paid' and paid_on >= m_start), 0),
    'revenue_prev_month', coalesce((select sum(amount) from fe, bounds where type = 'income' and status = 'paid' and paid_on >= pm_start and paid_on < m_start), 0),
    'expense_month', coalesce((select sum(amount) from fe, bounds where type = 'expense' and status = 'paid' and paid_on >= m_start), 0),
    'expense_prev_month', coalesce((select sum(amount) from fe, bounds where type = 'expense' and status = 'paid' and paid_on >= pm_start and paid_on < m_start), 0),
    'receivable_open', coalesce((select sum(amount) from fe where type = 'income' and status = 'pending'), 0),
    'receivable_overdue', coalesce((select sum(amount) from fe where type = 'income' and status = 'pending' and due_on < current_date), 0),
    'payable_open', coalesce((select sum(amount) from fe where type = 'expense' and status = 'pending'), 0),
    'payable_overdue', coalesce((select sum(amount) from fe where type = 'expense' and status = 'pending' and due_on < current_date), 0),
    'orders_month', (select count(*) from public.orders, bounds where organization_id = p_org and status in ('confirmed','fulfilled') and issued_on >= m_start),
    'sales_month', coalesce((select sum(total) from public.orders, bounds where organization_id = p_org and status in ('confirmed','fulfilled') and issued_on >= m_start), 0),
    'sales_prev_month', coalesce((select sum(total) from public.orders, bounds where organization_id = p_org and status in ('confirmed','fulfilled') and issued_on >= pm_start and issued_on < m_start), 0),
    'new_customers_month', (select count(*) from public.customers, bounds where organization_id = p_org and created_at >= m_start),
    'customers_total', (select count(*) from public.customers where organization_id = p_org),
    'low_stock', (select count(*) from public.product_stock where organization_id = p_org and is_low),
    'open_service_orders', (select count(*) from public.service_orders where organization_id = p_org and status in ('open','scheduled','in_progress')),
    'open_tasks', (select count(*) from public.tasks where organization_id = p_org and status in ('todo','doing')),
    'pipeline_value', coalesce((select sum(o.value) from public.opportunities o join public.pipeline_stages s on s.id = o.stage_id where o.organization_id = p_org and s.kind = 'open'), 0),
    'cash_balance', coalesce((select sum(opening_balance) from public.financial_accounts where organization_id = p_org and is_active), 0)
       + coalesce((select sum(case when type = 'income' then amount else -amount end) from fe where status = 'paid'), 0)
  );
$$;
grant execute on function public.dashboard_summary(uuid) to authenticated;

create or replace function public.monthly_cashflow(p_org uuid, p_months int default 12)
returns table (month date, income numeric, expense numeric, sales numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  with months as (
    select (date_trunc('month', current_date) - make_interval(months => g))::date as month
    from generate_series(0, greatest(least(p_months, 36), 1) - 1) g
  )
  select m.month,
    coalesce((select sum(amount) from public.financial_entries e where e.organization_id = p_org and e.type = 'income' and e.status = 'paid' and date_trunc('month', e.paid_on) = m.month), 0),
    coalesce((select sum(amount) from public.financial_entries e where e.organization_id = p_org and e.type = 'expense' and e.status = 'paid' and date_trunc('month', e.paid_on) = m.month), 0),
    coalesce((select sum(total) from public.orders o where o.organization_id = p_org and o.status in ('confirmed','fulfilled') and date_trunc('month', o.issued_on) = m.month), 0)
  from months m
  order by m.month;
$$;
grant execute on function public.monthly_cashflow(uuid, int) to authenticated;

create or replace function public.dre_report(p_org uuid, p_from date, p_to date)
returns table (dre_group text, category text, type text, amount numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(c.dre_group, case when e.type = 'income' then 'gross_revenue' else 'other' end),
         coalesce(c.name, 'Sem categoria'),
         e.type,
         sum(e.amount)
  from public.financial_entries e
  left join public.financial_categories c on c.id = e.category_id
  where e.organization_id = p_org and e.status = 'paid' and e.paid_on between p_from and p_to
  group by 1, 2, 3
  order by 1, 4 desc;
$$;
grant execute on function public.dre_report(uuid, date, date) to authenticated;

create or replace function public.top_products(p_org uuid, p_from date, p_to date, p_limit int default 10)
returns table (product_id uuid, name text, quantity numeric, revenue numeric, margin numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select i.product_id, p.name, sum(i.quantity), sum(i.total), sum(i.total - i.unit_cost * i.quantity)
  from public.order_items i
  join public.orders o on o.id = i.order_id
  join public.products p on p.id = i.product_id
  where i.organization_id = p_org and o.status in ('confirmed','fulfilled') and o.issued_on between p_from and p_to
  group by i.product_id, p.name
  order by sum(i.total) desc
  limit least(greatest(p_limit, 1), 100);
$$;
grant execute on function public.top_products(uuid, date, date, int) to authenticated;

create or replace function public.top_customers(p_org uuid, p_from date, p_to date, p_limit int default 10)
returns table (customer_id uuid, name text, orders bigint, revenue numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select o.customer_id, c.name, count(*), sum(o.total)
  from public.orders o join public.customers c on c.id = o.customer_id
  where o.organization_id = p_org and o.status in ('confirmed','fulfilled') and o.issued_on between p_from and p_to
  group by o.customer_id, c.name
  order by sum(o.total) desc
  limit least(greatest(p_limit, 1), 100);
$$;
grant execute on function public.top_customers(uuid, date, date, int) to authenticated;

create or replace function public.expense_by_category(p_org uuid, p_from date, p_to date)
returns table (category text, amount numeric, prev_amount numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  with cur as (
    select coalesce(c.name, 'Sem categoria') as category, sum(e.amount) as amount
    from public.financial_entries e left join public.financial_categories c on c.id = e.category_id
    where e.organization_id = p_org and e.type = 'expense' and e.status = 'paid' and e.paid_on between p_from and p_to
    group by 1
  ), prev as (
    select coalesce(c.name, 'Sem categoria') as category, sum(e.amount) as amount
    from public.financial_entries e left join public.financial_categories c on c.id = e.category_id
    where e.organization_id = p_org and e.type = 'expense' and e.status = 'paid'
      and e.paid_on between p_from - (p_to - p_from + 1) and p_from - 1
    group by 1
  )
  select coalesce(cur.category, prev.category), coalesce(cur.amount, 0), coalesce(prev.amount, 0)
  from cur full join prev on prev.category = cur.category
  order by 2 desc;
$$;
grant execute on function public.expense_by_category(uuid, date, date) to authenticated;
