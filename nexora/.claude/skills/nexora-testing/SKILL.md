---
name: nexora-testing
description: Estratégia e comandos de teste do NEXORA — testes SQL de RLS/regras, Vitest, Playwright e checagens de qualidade. Use ao escrever testes, depurar falhas ou validar uma entrega antes de commit no nexora/.
---

# Testes NEXORA

## Pirâmide
| Camada | Onde | Comando |
|---|---|---|
| Banco (RLS, RPCs, triggers) | `supabase/tests/*.sql` | `npm run test:db` |
| Unitário/integração (mocks) | `tests/unit/*.test.ts` (setup `tests/setup.ts`) | `npm test` |
| E2E navegador | `tests/e2e/` | `npm run test:e2e` (`--trace off`) |
| Estático | — | `npm run typecheck && npm run lint` |
| Build | — | `npm run build` |

Pré-requisito para banco/E2E: `npm run db:start && npm run db:reset`.

## Testes SQL (padrão do projeto)
Arquivo roda em transação com `ROLLBACK`. Usuários são inseridos em `auth.users`; login simulado:
```sql
select pg_temp.login('00000000-0000-0000-0000-00000000000a');  -- set role authenticated + jwt claims
insert into _results select 'Ana não enxerga clientes da empresa B',
  (select count(*) from public.customers where name = 'Cliente Secreto B') = 0, null;
do $$ begin
  insert into public.customers (organization_id, name) values ((select v from _ctx where k='org_b'), 'Invasor');
  insert into _results values ('Ana não insere na empresa B', false, 'insert permitido');
exception when insufficient_privilege or check_violation then
  insert into _results values ('Ana não insere na empresa B', true, null);
end $$;
```
Ids que o usuário testado não pode ver devem ser capturados antes em `_ctx`. Toda tabela/RPC nova precisa de caso positivo e de isolamento entre duas empresas.

## Vitest
Lógica pura isolada (ex.: `processAsaasEvent` com repositório em memória, `executeTool` com `ai-mock-db.ts`, `computeDre`, `buildSchema`). Nada de rede real.

## Playwright
`require('playwright')` já está instalado no ambiente (Chromium em `/opt/pw-browsers`). Fluxo crítico: cadastro → onboarding → produto → estoque → cliente → pedido → confirmar → liquidar → painel. Use nomes de empresa únicos (slug é único). Se cadastros falharem localmente, limpe `public.rate_limits` (5 cadastros/h por IP).

## Regras
- Nunca desativar/pular teste para passar o CI.
- Bug corrigido → teste que falharia antes.
- Relatar números reais em `PROJECT_STATUS.md`.
