-- =====================================================================
-- NEXORA — 0003 Billing (Asaas) e NEXORA AI
-- Tabelas de cobrança são escritas SOMENTE pelo servidor (service_role):
-- membros podem ler os dados da própria organização, nunca alterar.
-- =====================================================================

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  description text,
  percent_off int check (percent_off is null or percent_off between 1 and 100),
  amount_off numeric(12,2) check (amount_off is null or amount_off > 0),
  duration_cycles int check (duration_cycles is null or duration_cycles > 0),
  max_redemptions int check (max_redemptions is null or max_redemptions > 0),
  redemptions int not null default 0,
  valid_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (num_nonnulls(percent_off, amount_off) = 1)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  cycle public.billing_cycle not null default 'monthly',
  status text not null default 'trialing'
    check (status in ('trialing','pending','active','past_due','canceled','expired')),
  price numeric(12,2) not null check (price >= 0),
  coupon_id uuid references public.coupons (id),
  asaas_customer_id text,
  asaas_subscription_id text unique,
  billing_type text check (billing_type is null or billing_type in ('PIX','BOLETO','CREDIT_CARD','UNDEFINED')),
  trial_ends_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Apenas uma assinatura "viva" por organização
create unique index subscriptions_one_live_per_org on public.subscriptions (organization_id)
  where status in ('trialing','pending','active','past_due');
create index subscriptions_status_idx on public.subscriptions (status);
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  asaas_payment_id text not null unique,
  status text not null check (status in ('pending','confirmed','received','overdue','refunded','refund_requested','chargeback','canceled','failed')),
  billing_type text,
  value numeric(12,2) not null,
  net_value numeric(12,2),
  due_date date,
  paid_at timestamptz,
  invoice_url text,
  description text,
  raw_status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_transactions_org_idx on public.payment_transactions (organization_id, created_at desc);
create index payment_transactions_status_idx on public.payment_transactions (status);
create trigger payment_transactions_touch before update on public.payment_transactions
  for each row execute function public.touch_updated_at();

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  payment_transaction_id uuid unique references public.payment_transactions (id) on delete set null,
  number bigint generated always as identity,
  amount numeric(12,2) not null,
  status text not null check (status in ('open','paid','void','refunded')),
  period_start date,
  period_end date,
  issued_at timestamptz not null default now(),
  paid_at timestamptz,
  url text
);
create index invoices_org_idx on public.invoices (organization_id, issued_at desc);

-- Eventos recebidos do Asaas — persistidos ANTES do processamento.
create table public.asaas_webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,            -- id oficial do evento (evt_...)
  event_type text not null,
  payment_id text,
  subscription_id text,
  payload jsonb not null,                   -- payload bruto para auditoria/reprocessamento
  status text not null default 'received' check (status in ('received','processing','processed','ignored','failed')),
  attempts int not null default 0,
  error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create index asaas_webhook_events_status_idx on public.asaas_webhook_events (status, received_at);
create index asaas_webhook_events_payment_idx on public.asaas_webhook_events (payment_id);

-- =====================================================================
-- NEXORA AI
-- =====================================================================
create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title text not null default 'Nova conversa' check (char_length(title) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);
create index ai_conversations_org_user_idx on public.ai_conversations (organization_id, user_id, updated_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  conversation_id uuid not null,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 20000),
  tools_used text[] not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (organization_id, conversation_id) references public.ai_conversations (organization_id, id) on delete cascade
);
create index ai_messages_conversation_idx on public.ai_messages (organization_id, conversation_id, created_at);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  conversation_id uuid,
  model text not null,
  input_tokens int not null default 0 check (input_tokens >= 0),
  output_tokens int not null default 0 check (output_tokens >= 0),
  tool_calls int not null default 0,
  created_at timestamptz not null default now()
);
create index ai_usage_org_created_idx on public.ai_usage (organization_id, created_at desc);
