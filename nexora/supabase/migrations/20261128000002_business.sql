-- =====================================================================
-- NEXORA — 0002 Business domain
-- CRM, Comercial, Financeiro, Estoque, Compras, Produção, Serviços,
-- Pessoas e Marketing. Todas as tabelas carregam organization_id e
-- usam FKs compostas (organization_id, id) para impedir referências
-- cruzadas entre tenants mesmo que a aplicação falhe (defesa em
-- profundidade contra IDOR).
-- =====================================================================

-- Numeração sequencial por organização (ex.: PED-000123)
create table public.document_sequences (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null,
  last_value bigint not null default 0,
  primary key (organization_id, kind)
);

create or replace function public.next_document_number(p_org uuid, p_kind text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare v bigint;
begin
  insert into public.document_sequences (organization_id, kind, last_value)
  values (p_org, p_kind, 1)
  on conflict (organization_id, kind) do update set last_value = public.document_sequences.last_value + 1
  returning last_value into v;
  return v;
end;
$$;
revoke all on function public.next_document_number(uuid, text) from public;

create or replace function public.assign_document_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.number is null then
    new.number := public.next_document_number(new.organization_id, tg_table_name);
  end if;
  return new;
end;
$$;

-- =====================================================================
-- CRM
-- =====================================================================
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  channel text not null default 'email' check (channel in ('email','whatsapp','social','ads','event','referral','other')),
  status text not null default 'draft' check (status in ('draft','active','paused','finished')),
  budget numeric(14,2) not null default 0 check (budget >= 0),
  starts_on date,
  ends_on date,
  goal text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null default 'company' check (kind in ('person','company')),
  status text not null default 'active' check (status in ('lead','active','inactive')),
  name text not null check (char_length(name) between 2 and 160),
  trade_name text,
  document text check (document is null or document ~ '^[0-9]{11}$|^[0-9]{14}$'),
  email extensions.citext,
  phone text,
  city text,
  state text check (state is null or state ~ '^[A-Z]{2}$'),
  source text,
  campaign_id uuid,
  notes text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, campaign_id) references public.campaigns (organization_id, id) on delete set null (campaign_id)
);
create index customers_org_name_idx on public.customers (organization_id, name);
create index customers_org_status_idx on public.customers (organization_id, status);
create unique index customers_org_document_uq on public.customers (organization_id, document) where document is not null;

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 160),
  document text check (document is null or document ~ '^[0-9]{11}$|^[0-9]{14}$'),
  email extensions.citext,
  phone text,
  city text,
  state text check (state is null or state ~ '^[A-Z]{2}$'),
  payment_terms text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);
create index suppliers_org_name_idx on public.suppliers (organization_id, name);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid,
  supplier_id uuid,
  name text not null check (char_length(name) between 2 and 120),
  job_title text,
  email extensions.citext,
  phone text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete cascade,
  foreign key (organization_id, supplier_id) references public.suppliers (organization_id, id) on delete cascade,
  check (num_nonnulls(customer_id, supplier_id) <= 1)
);
create index contacts_org_customer_idx on public.contacts (organization_id, customer_id);
create index contacts_org_supplier_idx on public.contacts (organization_id, supplier_id);

create table public.interactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null,
  kind text not null default 'note' check (kind in ('note','call','email','meeting','whatsapp','visit')),
  subject text not null check (char_length(subject) between 2 and 200),
  body text,
  occurred_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete cascade
);
create index interactions_org_customer_idx on public.interactions (organization_id, customer_id, occurred_at desc);

create table public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  position int not null default 0,
  probability int not null default 10 check (probability between 0 and 100),
  kind text not null default 'open' check (kind in ('open','won','lost')),
  created_at timestamptz not null default now(),
  unique (organization_id, id)
);
create index pipeline_stages_org_idx on public.pipeline_stages (organization_id, position);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null,
  stage_id uuid not null,
  title text not null check (char_length(title) between 2 and 160),
  value numeric(14,2) not null default 0 check (value >= 0),
  expected_close_on date,
  owner_id uuid references auth.users (id) on delete set null default auth.uid(),
  lost_reason text,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete cascade,
  foreign key (organization_id, stage_id) references public.pipeline_stages (organization_id, id) on delete restrict
);
create index opportunities_org_stage_idx on public.opportunities (organization_id, stage_id);
create index opportunities_org_customer_idx on public.opportunities (organization_id, customer_id);

-- =====================================================================
-- Comercial
-- =====================================================================
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, name)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  category_id uuid,
  sku text check (sku is null or char_length(sku) <= 60),
  barcode text,
  name text not null check (char_length(name) between 2 and 160),
  description text,
  kind text not null default 'product' check (kind in ('product','raw_material','finished_good')),
  unit text not null default 'un' check (unit in ('un','kg','g','l','ml','m','m2','m3','cx','pct','h')),
  price numeric(14,2) not null default 0 check (price >= 0),
  cost numeric(14,2) not null default 0 check (cost >= 0),
  min_stock numeric(14,3) not null default 0 check (min_stock >= 0),
  track_stock boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, category_id) references public.product_categories (organization_id, id) on delete set null (category_id)
);
create index products_org_name_idx on public.products (organization_id, name);
create unique index products_org_sku_uq on public.products (organization_id, sku) where sku is not null;

create table public.services (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 160),
  description text,
  price numeric(14,2) not null default 0 check (price >= 0),
  duration_minutes int check (duration_minutes is null or duration_minutes between 5 and 1440),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);
create index services_org_name_idx on public.services (organization_id, name);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  number bigint,
  customer_id uuid not null,
  opportunity_id uuid,
  status text not null default 'draft' check (status in ('draft','sent','approved','rejected','expired','converted')),
  valid_until date,
  discount numeric(14,2) not null default 0 check (discount >= 0),
  subtotal numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  notes text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, number),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete restrict
);
create index quotes_org_status_idx on public.quotes (organization_id, status, created_at desc);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  quote_id uuid not null,
  product_id uuid,
  service_id uuid,
  description text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  total numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  foreign key (organization_id, quote_id) references public.quotes (organization_id, id) on delete cascade,
  foreign key (organization_id, product_id) references public.products (organization_id, id) on delete restrict,
  foreign key (organization_id, service_id) references public.services (organization_id, id) on delete restrict
);
create index quote_items_quote_idx on public.quote_items (organization_id, quote_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  number bigint,
  customer_id uuid not null,
  quote_id uuid,
  status text not null default 'draft' check (status in ('draft','confirmed','fulfilled','canceled')),
  issued_on date not null default current_date,
  due_on date,
  delivered_on date,
  discount numeric(14,2) not null default 0 check (discount >= 0),
  subtotal numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  payment_method text check (payment_method is null or payment_method in ('pix','card','boleto','cash','transfer','other')),
  warehouse_id uuid,
  notes text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, number),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete restrict,
  foreign key (organization_id, quote_id) references public.quotes (organization_id, id) on delete set null (quote_id)
);
create index orders_org_status_idx on public.orders (organization_id, status, issued_on desc);
create index orders_org_customer_idx on public.orders (organization_id, customer_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid not null,
  product_id uuid,
  service_id uuid,
  description text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  unit_cost numeric(14,2) not null default 0,
  total numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  foreign key (organization_id, order_id) references public.orders (organization_id, id) on delete cascade,
  foreign key (organization_id, product_id) references public.products (organization_id, id) on delete restrict,
  foreign key (organization_id, service_id) references public.services (organization_id, id) on delete restrict
);
create index order_items_order_idx on public.order_items (organization_id, order_id);
create index order_items_product_idx on public.order_items (organization_id, product_id);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null,
  title text not null check (char_length(title) between 2 and 160),
  status text not null default 'active' check (status in ('draft','active','suspended','ended')),
  starts_on date not null default current_date,
  ends_on date,
  monthly_value numeric(14,2) not null default 0 check (monthly_value >= 0),
  billing_day int check (billing_day is null or billing_day between 1 and 28),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete restrict,
  check (ends_on is null or ends_on >= starts_on)
);
create index contracts_org_idx on public.contracts (organization_id, status);

-- =====================================================================
-- Financeiro
-- =====================================================================
create table public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  kind text not null default 'bank' check (kind in ('bank','cash','card','wallet','investment')),
  bank_name text,
  opening_balance numeric(14,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

create table public.financial_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  type text not null check (type in ('income','expense')),
  dre_group text not null check (dre_group in ('gross_revenue','deductions','cogs','operating_expense','administrative_expense','financial_result','taxes','other')),
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, name, type)
);

create table public.cost_centers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  code text,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, name)
);

create table public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  type text not null check (type in ('income','expense')),
  status text not null default 'pending' check (status in ('pending','paid','canceled')),
  description text not null check (char_length(description) between 2 and 200),
  amount numeric(14,2) not null check (amount > 0),
  due_on date not null,
  paid_on date,
  category_id uuid,
  account_id uuid,
  cost_center_id uuid,
  customer_id uuid,
  supplier_id uuid,
  order_id uuid,
  purchase_order_id uuid,
  document_ref text,
  notes text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, category_id) references public.financial_categories (organization_id, id) on delete set null (category_id),
  foreign key (organization_id, account_id) references public.financial_accounts (organization_id, id) on delete set null (account_id),
  foreign key (organization_id, cost_center_id) references public.cost_centers (organization_id, id) on delete set null (cost_center_id),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete set null (customer_id),
  foreign key (organization_id, supplier_id) references public.suppliers (organization_id, id) on delete set null (supplier_id),
  foreign key (organization_id, order_id) references public.orders (organization_id, id) on delete set null (order_id),
  check ((status = 'paid') = (paid_on is not null))
);
create index financial_entries_org_due_idx on public.financial_entries (organization_id, due_on);
create index financial_entries_org_status_idx on public.financial_entries (organization_id, type, status);
create index financial_entries_org_paid_idx on public.financial_entries (organization_id, paid_on) where paid_on is not null;
create index financial_entries_org_customer_idx on public.financial_entries (organization_id, customer_id);

-- =====================================================================
-- Estoque
-- =====================================================================
create table public.warehouses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  address text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, name)
);
create unique index warehouses_one_default on public.warehouses (organization_id) where is_default;

alter table public.orders
  add constraint orders_warehouse_fk foreign key (organization_id, warehouse_id)
  references public.warehouses (organization_id, id) on delete set null (warehouse_id);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  product_id uuid not null,
  warehouse_id uuid not null,
  type text not null check (type in ('in','out','adjustment')),
  quantity numeric(14,3) not null check (quantity <> 0),
  unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
  reason text not null default 'manual' check (reason in ('manual','purchase','sale','transfer','production','inventory','return','loss')),
  transfer_id uuid,
  order_id uuid,
  purchase_order_id uuid,
  production_order_id uuid,
  notes text,
  occurred_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organization_id, product_id) references public.products (organization_id, id) on delete restrict,
  foreign key (organization_id, warehouse_id) references public.warehouses (organization_id, id) on delete restrict,
  -- in: quantidade positiva; out: negativa; adjustment: qualquer sinal
  check ((type = 'in' and quantity > 0) or (type = 'out' and quantity < 0) or type = 'adjustment')
);
create index stock_movements_org_product_idx on public.stock_movements (organization_id, product_id, warehouse_id);
create index stock_movements_org_occurred_idx on public.stock_movements (organization_id, occurred_at desc);

-- Saldo por produto/depósito (security_invoker → respeita RLS do chamador)
create view public.stock_levels with (security_invoker = true) as
select
  m.organization_id,
  m.product_id,
  m.warehouse_id,
  sum(m.quantity)::numeric(14,3) as quantity
from public.stock_movements m
group by m.organization_id, m.product_id, m.warehouse_id;

create view public.product_stock with (security_invoker = true) as
select
  p.organization_id,
  p.id as product_id,
  p.name,
  p.sku,
  p.unit,
  p.min_stock,
  p.cost,
  p.price,
  coalesce(sum(m.quantity), 0)::numeric(14,3) as quantity,
  (p.track_stock and coalesce(sum(m.quantity), 0) <= p.min_stock) as is_low
from public.products p
left join public.stock_movements m on m.organization_id = p.organization_id and m.product_id = p.id
where p.is_active
group by p.id;

create table public.inventory_counts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  warehouse_id uuid not null,
  status text not null default 'open' check (status in ('open','applied','canceled')),
  notes text,
  applied_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, warehouse_id) references public.warehouses (organization_id, id) on delete restrict
);

create table public.inventory_count_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  inventory_count_id uuid not null,
  product_id uuid not null,
  counted_quantity numeric(14,3) not null check (counted_quantity >= 0),
  foreign key (organization_id, inventory_count_id) references public.inventory_counts (organization_id, id) on delete cascade,
  foreign key (organization_id, product_id) references public.products (organization_id, id) on delete restrict,
  unique (inventory_count_id, product_id)
);

-- =====================================================================
-- Compras
-- =====================================================================
create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  number bigint,
  supplier_id uuid not null,
  warehouse_id uuid,
  status text not null default 'requested' check (status in ('requested','approved','ordered','received','canceled')),
  expected_on date,
  received_on date,
  total numeric(14,2) not null default 0,
  notes text,
  requested_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, number),
  foreign key (organization_id, supplier_id) references public.suppliers (organization_id, id) on delete restrict,
  foreign key (organization_id, warehouse_id) references public.warehouses (organization_id, id) on delete set null (warehouse_id)
);
create index purchase_orders_org_status_idx on public.purchase_orders (organization_id, status);

create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  purchase_order_id uuid not null,
  product_id uuid not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_cost numeric(14,2) not null check (unit_cost >= 0),
  total numeric(14,2) generated always as (round(quantity * unit_cost, 2)) stored,
  foreign key (organization_id, purchase_order_id) references public.purchase_orders (organization_id, id) on delete cascade,
  foreign key (organization_id, product_id) references public.products (organization_id, id) on delete restrict
);
create index purchase_order_items_po_idx on public.purchase_order_items (organization_id, purchase_order_id);

alter table public.financial_entries
  add constraint financial_entries_po_fk foreign key (organization_id, purchase_order_id)
  references public.purchase_orders (organization_id, id) on delete set null (purchase_order_id);

-- =====================================================================
-- Produção
-- =====================================================================
create table public.bill_of_materials (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  product_id uuid not null,       -- produto acabado
  component_id uuid not null,     -- matéria-prima
  quantity numeric(14,4) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  foreign key (organization_id, product_id) references public.products (organization_id, id) on delete cascade,
  foreign key (organization_id, component_id) references public.products (organization_id, id) on delete restrict,
  unique (organization_id, product_id, component_id),
  check (product_id <> component_id)
);

create table public.production_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  number bigint,
  product_id uuid not null,
  warehouse_id uuid not null,
  quantity numeric(14,3) not null check (quantity > 0),
  status text not null default 'planned' check (status in ('planned','in_progress','done','canceled')),
  due_on date,
  started_at timestamptz,
  finished_at timestamptz,
  total_cost numeric(14,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, number),
  foreign key (organization_id, product_id) references public.products (organization_id, id) on delete restrict,
  foreign key (organization_id, warehouse_id) references public.warehouses (organization_id, id) on delete restrict
);

-- =====================================================================
-- Pessoas
-- =====================================================================
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, name)
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  department_id uuid,
  name text not null check (char_length(name) between 2 and 120),
  email extensions.citext,
  phone text,
  job_title text,
  is_technician boolean not null default false,
  hired_on date,
  status text not null default 'active' check (status in ('active','vacation','leave','terminated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, department_id) references public.departments (organization_id, id) on delete set null (department_id)
);
create index employees_org_name_idx on public.employees (organization_id, name);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 200),
  description text,
  status text not null default 'todo' check (status in ('todo','doing','done','canceled')),
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  assignee_id uuid,
  customer_id uuid,
  due_on date,
  completed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, assignee_id) references public.employees (organization_id, id) on delete set null (assignee_id),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete set null (customer_id)
);
create index tasks_org_status_idx on public.tasks (organization_id, status, due_on);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  metric text not null default 'revenue' check (metric in ('revenue','orders','new_customers','custom')),
  target numeric(14,2) not null check (target > 0),
  current_value numeric(14,2) not null default 0,
  period_start date not null,
  period_end date not null,
  owner_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, owner_id) references public.employees (organization_id, id) on delete set null (owner_id),
  check (period_end >= period_start)
);

-- =====================================================================
-- Serviços
-- =====================================================================
create table public.service_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  number bigint,
  customer_id uuid not null,
  service_id uuid,
  technician_id uuid,
  status text not null default 'open' check (status in ('open','scheduled','in_progress','done','delivered','canceled')),
  title text not null check (char_length(title) between 2 and 200),
  description text,
  scheduled_at timestamptz,
  completed_at timestamptz,
  value numeric(14,2) not null default 0 check (value >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, number),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete restrict,
  foreign key (organization_id, service_id) references public.services (organization_id, id) on delete set null (service_id),
  foreign key (organization_id, technician_id) references public.employees (organization_id, id) on delete set null (technician_id)
);
create index service_orders_org_status_idx on public.service_orders (organization_id, status, scheduled_at);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null,
  service_id uuid,
  employee_id uuid,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','confirmed','done','no_show','canceled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, customer_id) references public.customers (organization_id, id) on delete cascade,
  foreign key (organization_id, service_id) references public.services (organization_id, id) on delete set null (service_id),
  foreign key (organization_id, employee_id) references public.employees (organization_id, id) on delete set null (employee_id),
  check (ends_at > starts_at)
);
create index appointments_org_start_idx on public.appointments (organization_id, starts_at);

-- Triggers de numeração
create trigger quotes_number before insert on public.quotes for each row execute function public.assign_document_number();
create trigger orders_number before insert on public.orders for each row execute function public.assign_document_number();
create trigger purchase_orders_number before insert on public.purchase_orders for each row execute function public.assign_document_number();
create trigger production_orders_number before insert on public.production_orders for each row execute function public.assign_document_number();
create trigger service_orders_number before insert on public.service_orders for each row execute function public.assign_document_number();
