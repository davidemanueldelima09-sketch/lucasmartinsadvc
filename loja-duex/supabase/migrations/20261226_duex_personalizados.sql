-- Pedidos personalizados do site (contém CPF e endereço).
-- RLS ligada e nenhuma política: só a função duex-personalizados (service role) lê e grava.
create table if not exists public.duex_personalizados (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  loja_id uuid not null references public.g3d_lojas(id) on delete cascade,
  criado_em timestamptz not null default now(),
  status text not null default 'novo' check (status in ('novo','producao','pronto','entregue','cancelado')),
  valor numeric(10,2),
  nome text not null,
  whatsapp text not null,
  cpf text not null,
  cep text not null default '',
  rua text not null,
  bairro text not null default '',
  cidade text not null,
  produto text not null,
  quantidade int not null default 1,
  detalhes text not null default '',
  fotos_produto text[] not null default '{}',
  fotos_exemplo text[] not null default '{}'
);
create index if not exists duex_personalizados_loja on public.duex_personalizados (loja_id, criado_em desc);
alter table public.duex_personalizados enable row level security;
revoke all on public.duex_personalizados from anon, authenticated;
