-- Loja virtual: endereço público da loja, vitrine, fotos e notificações push.

-- endereço do site (ex.: duex3d)
alter table public.g3d_lojas add column if not exists slug text;
do $$ begin
  alter table public.g3d_lojas add constraint g3d_lojas_slug_formato check (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$');
exception when duplicate_object then null; end $$;
create unique index if not exists g3d_lojas_slug_unico on public.g3d_lojas (slug) where slug is not null;

-- vitrine pública: só nome, preço, categoria e os campos do site dos produtos publicados (nunca custos)
create or replace function public.g3d_vitrine(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'loja', jsonb_build_object(
      'nome', coalesce(c.dados->>'nomeLoja', l.nome),
      'site', coalesce(c.dados->'site', '{}'::jsonb)
    ),
    'produtos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'nome', r.dados->>'nome',
        'categoria', coalesce(r.dados->>'categoria', ''),
        'preco', coalesce((r.dados->>'preco')::numeric, 0),
        'precoPromo', coalesce((r.dados->'site'->>'precoPromo')::numeric, 0),
        'descricao', coalesce(r.dados->'site'->>'descricao', ''),
        'fotos', coalesce(r.dados->'site'->'fotos', '[]'::jsonb),
        'destaque', coalesce((r.dados->'site'->>'destaque')::boolean, false),
        'cores', coalesce(r.dados->'site'->>'cores', ''),
        'prazo', coalesce(r.dados->'site'->>'prazo', ''),
        'ordem', coalesce((r.dados->'site'->>'ordem')::int, 0)
      ) order by coalesce((r.dados->'site'->>'ordem')::int, 0), r.dados->>'nome')
      from public.g3d_registros r
      where r.loja_id = l.id and r.colecao = 'produtos' and (r.dados->'site'->>'publicado')::boolean is true
    ), '[]'::jsonb)
  )
  from public.g3d_lojas l
  left join public.g3d_registros c on c.loja_id = l.id and c.colecao = 'config' and c.id = 'config'
  where l.slug = lower(p_slug)
$$;
revoke all on function public.g3d_vitrine(text) from public;
grant execute on function public.g3d_vitrine(text) to anon, authenticated;

-- fotos dos produtos (leitura pública; só membros da loja enviam/apagam na pasta da loja)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('g3d-fotos', 'g3d-fotos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists g3d_fotos_enviar on storage.objects;
create policy g3d_fotos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'g3d-fotos' and public.g3d_eh_membro(((storage.foldername(name))[1])::uuid));
drop policy if exists g3d_fotos_alterar on storage.objects;
create policy g3d_fotos_alterar on storage.objects for update to authenticated
  using (bucket_id = 'g3d-fotos' and public.g3d_eh_membro(((storage.foldername(name))[1])::uuid));
drop policy if exists g3d_fotos_apagar on storage.objects;
create policy g3d_fotos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'g3d-fotos' and public.g3d_eh_membro(((storage.foldername(name))[1])::uuid));

-- aparelhos que recebem notificação de pedido novo
create table if not exists public.g3d_push (
  endpoint text primary key,
  loja_id uuid not null references public.g3d_lojas on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  aparelho text,
  criado_em timestamptz not null default now()
);
alter table public.g3d_push enable row level security;
drop policy if exists g3d_push_meus on public.g3d_push;
create policy g3d_push_meus on public.g3d_push for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.g3d_eh_membro(loja_id));
grant select, insert, update, delete on public.g3d_push to authenticated;
revoke all on public.g3d_push from anon;
