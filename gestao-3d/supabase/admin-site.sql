-- Admin do site da loja: senha (só o hash PBKDF2) e registro de tentativas de login.
-- Sem políticas de acesso: só a função do servidor (service role) lê e escreve.
create table if not exists public.g3d_admin_site (
  loja_id uuid primary key references public.g3d_lojas on delete cascade,
  senha_hash text not null,
  salt text not null,
  iteracoes int not null default 210000,
  atualizado_em timestamptz not null default now()
);
create table if not exists public.g3d_admin_tentativas (
  id bigserial primary key,
  loja_id uuid references public.g3d_lojas on delete cascade,
  ip text,
  ok boolean not null,
  quando timestamptz not null default now()
);
create index if not exists g3d_admin_tentativas_quando on public.g3d_admin_tentativas (quando);
alter table public.g3d_admin_site enable row level security;
alter table public.g3d_admin_tentativas enable row level security;
revoke all on public.g3d_admin_site, public.g3d_admin_tentativas from anon, authenticated;
