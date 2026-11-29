---
name: nexora-frontend
description: Como construir telas no painel NEXORA (Next.js 16 App Router, React 19, motor de recursos, formulários). Use ao adicionar cadastros, páginas de detalhe, formulários, server actions de UI ou navegação no nexora/.
---

# Frontend NEXORA

## Next.js 16 — lembretes
- `params`, `searchParams`, `cookies()`, `headers()` são **Promises**: `const { id } = await params`.
- `src/proxy.ts` (não `middleware.ts`). `next lint` não existe: use `npm run lint`.
- Leia `node_modules/next/dist/docs/` antes de API nova.

## Novo cadastro = entrada no registry
`src/lib/resources/registry.ts`:
```ts
"pessoas/departamentos": {
  key: "pessoas/departamentos", table: "departments", module: "people", area: "people",
  title: "Departamentos", singular: "departamento", description: "Estrutura organizacional.",
  basePath: "/app/pessoas/departamentos",
  select: "id, name, created_at", searchColumns: ["name"], orderBy: { column: "name", ascending: true },
  columns: [{ key: "name", label: "Departamento", primary: true }, { key: "created_at", label: "Criado em", format: "date" }],
  fields: [{ name: "name", label: "Nome", type: "text", required: true, maxLength: 80, span: 6 }],
},
```
- A rota `app/[section]/[resource]` já serve lista/novo/edição. Se a pasta for estática (ex.: `vendas/pedidos`), crie `page.tsx`, `novo/page.tsx`, `[id]/editar/page.tsx` chamando `ResourceListPage/NewPage/EditPage`.
- Relações: `type: "relation", relation: { table, label, filter? }` — a tabela entra automaticamente em `ALLOWED_RELATION_TABLES`.
- Colunas de relação: `path: "customers.name"` e incluir `customers(name)` no `select`.
- Ajuste server-side: `transform` (ex.: saída de estoque vira quantidade negativa).
- Ação por linha: `rowAction={(row) => ...}` em `ResourceListPage` (ex.: liquidar lançamento).

## Formulários
- Formulário genérico: `useActionState(saveResource)`; erros por campo em `state.errors`; valores preservados em `state.values`.
- Formulário custom com validação no cliente: React Hook Form + `zodResolver` + `useWatch` (não `watch`); envie com `startTransition(() => action(fd))`. **Sempre** revalide no servidor.
- Ação simples: `<form action={serverAction}>` + inputs hidden; destrutiva: `ConfirmButton`.

## Server actions de UI
Retornam por redirect: `redirect(\`${path}?ok=updated\`)` ou `?erro=<mensagem amigável>` (`friendlyDbError`). O `Flash` mostra toast e limpa a URL.

## Pureza (React Compiler/ESLint)
Não chame `Date.now()`/`new Date()` relativo durante render: use `daysSince`, `daysUntil`, `isoDateOffset` de `src/lib/utils/format.ts`. Não declare componentes dentro de componentes (use funções que retornam JSX).

## Validação
- [ ] `npx tsc --noEmit` e `npm run lint` limpos
- [ ] Testar no navegador: criar, editar, erro de validação, vazio
- [ ] Leitura sem permissão de escrita mostra estado somente leitura
