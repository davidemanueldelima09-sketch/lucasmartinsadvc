-- NEXORA — Nicho do negócio (30/11/2026)
-- Refina o segmento (ex.: segmento "clinic" → nicho "dentistas") para adaptar o painel,
-- o vocabulário e os atalhos. A lista de nichos vive no código (src/lib/niches.ts);
-- aqui só guardamos o identificador, validado pelo formato.
alter table public.organizations
  add column if not exists niche text
  check (niche is null or niche ~ '^[a-z0-9-]{2,40}$');

comment on column public.organizations.niche is 'Nicho do negócio (slug de src/lib/niches.ts). Atualizado por quem tem settings.manage (RLS organizations_update).';
