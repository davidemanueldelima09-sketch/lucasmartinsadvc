---
name: nexora-architecture
description: Mapa da arquitetura do NEXORA e onde cada coisa deve morar. Use ANTES de criar módulos, rotas, tabelas, server actions ou integrações novas no projeto nexora/, ou quando precisar decidir entre motor de recursos, página dedicada ou RPC.
---

# Arquitetura NEXORA

## Camadas (de fora para dentro)
1. `src/proxy.ts` — sessão Supabase, rotas protegidas, slug de subdomínio → header `x-nexora-org` (header vindo do cliente é descartado).
2. `src/app/**` — Server Components por padrão; Client Components só para interação.
3. `src/lib/auth/context.ts` — `requireOrg()`, `requirePermission(perm)`, `requireModule(module, perm?)`.
4. `src/lib/actions/*.ts` e `src/lib/resources/actions.ts` — mutations (`"use server"`).
5. `supabase/migrations` — schema, RLS, RPCs. **A segurança mora aqui.**

## Árvore de decisão
| Preciso de... | Faça |
|---|---|
| Cadastro simples (lista + form) | entrada em `src/lib/resources/registry.ts` (ver `nexora-frontend`) |
| Documento com itens / fluxo de status | página dedicada como `src/app/app/vendas/pedidos/[id]/page.tsx` + `DocumentView` |
| Operação que altera >1 tabela | RPC `SECURITY DEFINER` em nova migration (ver `nexora-database`) |
| Relatório/agregação | função `SECURITY INVOKER` (RLS aplica) ou query com `.eq("organization_id", ...)` |
| Integração externa | `src/lib/integrations/<nome>/` com client tipado + lógica pura testável |
| Algo só do superadmin | `src/app/admin/**` + `requireSuperadmin()` + `createAdminClient()` + audit `admin` |

## Rotas
- Site: `src/app/(site)`; auth: `src/app/(auth)`; onboarding: `src/app/onboarding`.
- Painel: `src/app/app/**`. Rota genérica `app/[section]/[resource]/{page,novo,[id]}` atende o registry; pastas estáticas (ex.: `vendas/pedidos/`) têm precedência e devem ter `page.tsx`, `novo/` e `[id]/editar/` próprios.
- APIs: `src/app/api/webhooks/asaas`, `api/ai/chat`, `api/reports/[type]`.

## Padrão de página do painel
```tsx
export default async function Page() {
  const ctx = await requireModule("inventory", "inventory.read");
  const supabase = await createClient();
  const { data } = await supabase.from("warehouses").select("id, name")
    .eq("organization_id", ctx.org.id);
  // ...
}
```

## Navegação
`src/lib/navigation.ts` (`NAVIGATION`): cada item declara `module` e `perm`; `visibleNavigation()` filtra pelo contexto. Novo módulo = item aqui + linha em `modules` (migration de dados) + recomendações por segmento.

## Validação
- [ ] Rota protegida por `requireModule`/`requirePermission`
- [ ] Mutação valida Zod e usa `ctx.org.id`
- [ ] `npm run typecheck && npm run lint && npm test && npm run test:db`
- [ ] Documentar decisão relevante em `DECISIONS.md`
