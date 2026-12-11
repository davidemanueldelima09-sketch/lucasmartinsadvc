-- NEXORA — prova de aceite de Termos, Política de Privacidade e condições da assinatura
-- (LGPD art. 8º §2º: ônus da prova do consentimento é do controlador; CDC: informação clara sobre a contratação).
create table public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  document text not null check (document in ('terms', 'privacy', 'subscription')),
  version text not null check (version ~ '^\d{4}-\d{2}-\d{2}$'),
  accepted_at timestamptz not null default now(),
  ip inet,
  user_agent text
);
create index legal_acceptances_user_idx on public.legal_acceptances (user_id, document, accepted_at desc);

alter table public.legal_acceptances enable row level security;
-- O próprio usuário consulta seus aceites; ninguém altera ou apaga pela API (só service role grava).
create policy legal_acceptances_select_own on public.legal_acceptances for select to authenticated using (user_id = auth.uid());
create policy legal_acceptances_select_superadmin on public.legal_acceptances for select to authenticated using (public.is_superadmin());
revoke all on public.legal_acceptances from anon;
grant select on public.legal_acceptances to authenticated;
