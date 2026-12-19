-- Nicho da empresa: só quem tem settings.manage altera; formato validado; outra empresa não mexe.
begin;
create temp table _r (name text, ok boolean);
grant all on _r to authenticated, anon;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'niche-owner@test.local'),
  ('00000000-0000-0000-0000-0000000000c2', 'niche-viewer@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'niche-outsider@test.local');
insert into public.organizations (id, name, slug, created_by) values
  ('00000000-0000-0000-0000-00000000c0a1', 'Clínica Teste', 'clinica-teste-niche', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-00000000c0b2', 'Outra', 'outra-teste-niche', '00000000-0000-0000-0000-0000000000c3');
insert into public.organization_members (organization_id, user_id, role, status) values
  ('00000000-0000-0000-0000-00000000c0a1', '00000000-0000-0000-0000-0000000000c1', 'owner', 'active'),
  ('00000000-0000-0000-0000-00000000c0a1', '00000000-0000-0000-0000-0000000000c2', 'viewer', 'active'),
  ('00000000-0000-0000-0000-00000000c0b2', '00000000-0000-0000-0000-0000000000c3', 'owner', 'active');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
update public.organizations set niche = 'dentistas' where id = '00000000-0000-0000-0000-00000000c0a1';
insert into _r select 'dono define o nicho', (select niche from public.organizations where id = '00000000-0000-0000-0000-00000000c0a1') = 'dentistas';
do $$ begin
  begin
    update public.organizations set niche = 'Nicho Inválido!' where id = '00000000-0000-0000-0000-00000000c0a1';
    insert into _r values ('formato inválido é recusado', false);
  exception when check_violation then insert into _r values ('formato inválido é recusado', true);
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
update public.organizations set niche = 'mercados' where id = '00000000-0000-0000-0000-00000000c0a1';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
update public.organizations set niche = 'restaurantes' where id = '00000000-0000-0000-0000-00000000c0a1';

reset role;
insert into _r select 'leitura e outra empresa não alteram o nicho', (select niche from public.organizations where id = '00000000-0000-0000-0000-00000000c0a1') = 'dentistas';

select name, case when ok then 'ok' else 'FALHOU' end from _r;
do $$ begin if exists (select 1 from _r where not ok) then raise exception 'testes de nicho falharam'; end if; end $$;
rollback;
