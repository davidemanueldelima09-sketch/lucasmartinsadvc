---
name: nexora-performance
description: Diretrizes de desempenho do NEXORA (consultas Supabase, índices, RSC, paginação, bundle). Use ao criar listas, dashboards, relatórios, consultas pesadas ou ao investigar lentidão no nexora/.
---

# Performance NEXORA

## Banco
- Índices sempre começando por `organization_id` (ex.: `orders (organization_id, status, issued_on desc)`).
- Agregações no Postgres (RPCs `dashboard_summary`, `monthly_cashflow`, `top_products`), não em JS sobre milhares de linhas.
- `select` só das colunas usadas (o registry define `select` explícito); `count: "exact"` apenas em listas paginadas.
- Paginação por `range` (`PAGE_SIZE = 25` em `src/lib/resources/data.ts`); limites duros (`limit(500)`) em selects de relação.
- Funções de autorização são `stable` — evite chamá-las em loops de aplicação.
- Use `explain analyze` com `set role authenticated` + claims para medir com RLS ativa.

## Next.js
- Server Components por padrão; `Promise.all` para consultas independentes (padrão do painel).
- `getOrgContext` usa `React.cache` — chame `requireOrg()` à vontade na mesma requisição.
- Client Components pequenos (gráficos, diálogos, kanban); não importe `server-only` neles.
- `loading.tsx` com skeleton em segmentos lentos; `revalidatePath` só no caminho afetado.
- Bibliotecas pesadas (`exceljs`) apenas em route handlers (`serverExternalPackages`).

## Rate limit e custo
IA: cota mensal + 12/min; exportações com rate limit. Evite chamadas à IA em renderização.

## Checklist
- [ ] Nova consulta filtrada por `organization_id` e coberta por índice
- [ ] Sem N+1 (use joins do PostgREST: `customers(name)`)
- [ ] Lista paginada
- [ ] `npm run build` sem avisos de bundle grande novo
