---
name: nexora-backend
description: Padrões de servidor do NEXORA — server actions, route handlers, validação Zod, erros, clientes Supabase e RPCs. Use ao escrever qualquer código "use server", rota em src/app/api ou lógica de negócio no nexora/.
---

# Backend NEXORA

## Clientes Supabase
| Cliente | Arquivo | Quando |
|---|---|---|
| Usuário (RLS) | `src/lib/supabase/server.ts` `createClient()` | **padrão** para tudo |
| Service role (ignora RLS) | `src/lib/supabase/admin.ts` `createAdminClient()` | webhook, superadmin após `requireSuperadmin`, rate limit, uso de IA, contato público |
| Browser | `src/lib/supabase/client.ts` | raro (auth no cliente) |

## Esqueleto de server action
```ts
"use server";
export async function settleEntry(fd: FormData) {
  const id = z.string().uuid().parse(fd.get("id"));
  const ctx = await requireOrg();
  if (!ctx.permissions.has("finance.write")) redirect("/app?erro=permissao");
  const supabase = await createClient();
  const { error } = await supabase.rpc("settle_financial_entry", { p_org: ctx.org.id, p_entry: id });
  if (error) redirect(`/app/financeiro?erro=${encodeURIComponent(friendlyDbError(error))}`);
  revalidatePath("/app/financeiro");
  redirect("/app/financeiro?ok=done");
}
```
Regras: Zod em **toda** entrada (`FormData`, JSON, search params); `organization_id` de `ctx.org.id`; updates/deletes com `.eq("organization_id", ctx.org.id)`; nunca devolver mensagem crua do banco — use `friendlyDbError` (`src/lib/errors.ts`), que já traduz 23505/23503/23502/42501 e repassa mensagens de regra das RPCs (códigos 22023/23514/55000/54000/P0002).

## Quando usar RPC
Mais de uma tabela, invariantes (estoque, totais, status) ou permissões cruzadas → função SQL `SECURITY DEFINER` com `perform public._require_permission(p_org, 'area.acao')` (ver `nexora-database`). Exemplos: `confirm_order`, `receive_purchase_order`, `complete_production_order`.

## Route handlers
- Webhooks: ler corpo bruto, limite de tamanho, autenticar, validar Zod, responder rápido (ver `nexora-asaas`).
- Exportações (`api/reports/[type]`): `requireOrg` + permissão + `rateLimit` + audit `export`.
- IA (`api/ai/chat`): ver `nexora-ai`.

## Rate limit
```ts
if (!(await rateLimit(`login:${ip}`, 20, 300))) return { error: "Muitas tentativas..." };
```
`src/lib/rate-limit.ts` usa `check_rate_limit` no Postgres; falha fechada por padrão.

## Ambiente
`src/lib/env.ts` valida variáveis; `isAsaasConfigured()` / `isAiConfigured()` — sem credencial, mostrar "pendente de configuração", **nunca simular**.

## Validação
- [ ] Teste unitário da lógica pura (Vitest) quando houver regra
- [ ] Teste SQL se criou/alterou RPC
- [ ] Nenhum `createAdminClient()` novo sem justificativa em `SECURITY.md`
