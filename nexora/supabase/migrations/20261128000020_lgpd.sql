-- =====================================================================
-- NEXORA — 0020 LGPD: exclusão definitiva de organização
-- delete_organization(): só o proprietário, confirmação pelo slug,
-- bloqueia se houver assinatura paga ativa no Asaas. A trilha da
-- organização é apagada junto; fica um registro resumido sem vínculo.
-- =====================================================================

-- Auditoria linha a linha é desligada durante a exclusão (as linhas
-- inseridas referenciariam a organização que está sendo removida).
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
  -- Exclusão definitiva de organização (LGPD): não auditar linha a linha
  if coalesce(current_setting('nexora.purging_org', true), '') <> '' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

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

-- Itens de documentos finalizados também podem ser removidos durante a exclusão.
create or replace function public.lock_document_items()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_status text;
begin
  if coalesce(current_setting('nexora.purging_org', true), '') <> '' then
    return coalesce(new, old);
  end if;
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

create or replace function public.delete_organization(p_org uuid, p_confirm text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org public.organizations;
begin
  if auth.uid() is null then
    raise exception 'Não autenticado' using errcode = '28000';
  end if;
  select * into v_org from public.organizations where id = p_org for update;
  if v_org.id is null or public.org_role_of(p_org) is distinct from 'owner' then
    raise exception 'Apenas o proprietário pode excluir a empresa' using errcode = '42501';
  end if;
  if lower(trim(coalesce(p_confirm, ''))) <> v_org.slug then
    raise exception 'Confirmação incorreta: digite o endereço da empresa (%) para confirmar', v_org.slug using errcode = '22023';
  end if;
  if exists (
    select 1 from public.subscriptions
    where organization_id = p_org and status in ('active','past_due')
      and asaas_subscription_id is not null and not cancel_at_period_end
  ) then
    raise exception 'Cancele o plano em Configurações › Plano e cobrança antes de excluir a empresa' using errcode = '55000';
  end if;

  insert into public.audit_logs (organization_id, actor_id, action, entity, entity_id, summary)
  values (null, auth.uid(), 'delete', 'organizations', p_org::text,
          format('Empresa "%s" (%s) excluída definitivamente pelo proprietário (LGPD)', v_org.name, v_org.slug));

  perform set_config('nexora.purging_org', p_org::text, true);

  -- Ordem explícita: FKs internas RESTRICT (pedidos→clientes, itens→produtos…)
  -- são checadas imediatamente, então removemos dependentes antes dos referenciados.
  delete from public.stock_movements where organization_id = p_org;
  delete from public.inventory_count_items where organization_id = p_org;
  delete from public.inventory_counts where organization_id = p_org;
  delete from public.financial_entries where organization_id = p_org;
  delete from public.order_items where organization_id = p_org;
  delete from public.quote_items where organization_id = p_org;
  delete from public.purchase_order_items where organization_id = p_org;
  delete from public.orders where organization_id = p_org;
  delete from public.quotes where organization_id = p_org;
  delete from public.purchase_orders where organization_id = p_org;
  delete from public.production_orders where organization_id = p_org;
  delete from public.bill_of_materials where organization_id = p_org;
  delete from public.service_orders where organization_id = p_org;
  delete from public.appointments where organization_id = p_org;
  delete from public.contracts where organization_id = p_org;
  delete from public.opportunities where organization_id = p_org;
  delete from public.organizations where id = p_org;

  perform set_config('nexora.purging_org', '', true);
end;
$$;
revoke all on function public.delete_organization(uuid, text) from public, anon;
grant execute on function public.delete_organization(uuid, text) to authenticated;
