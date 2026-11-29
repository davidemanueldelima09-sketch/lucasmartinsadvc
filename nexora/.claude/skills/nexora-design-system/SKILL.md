---
name: nexora-design-system
description: Tokens, cores, tipografia e componentes do design system NEXORA. Use ao criar ou revisar qualquer UI, gráfico, badge, estado vazio/erro/loading, ou ao escolher cores no projeto nexora/.
---

# Design system NEXORA

## Identidade
- Estrutura: preto `#0B0B0D` e branco. Destaque/ação primária: rosa `#FF168D`. IA e recursos especiais: roxo `#852BDE` (somente). Alertas/indicadores: amarelo `#FFE500`. **Nunca azul.**
- Neutros sem matiz azul (escala pura). Fonte Geist Sans/Mono (`geist` package). Números: classe `tabular`.

## Tokens (`src/app/globals.css`, Tailwind 4 `@theme inline`)
Use classes semânticas, não hex: `bg-background`, `bg-surface`, `bg-surface-2/3`, `text-foreground`, `text-muted`, `text-subtle`, `border-border(-strong)`, `bg-primary`/`text-primary-ink`/`bg-primary-soft`, `bg-ai`/`text-ai-ink`/`bg-ai-soft`, `bg-warning-soft`/`text-warning-ink`, `text-success`, `text-danger`. Modo escuro pela classe `.dark` (next-themes) — os tokens já trocam.
Raios: `rounded-md` (8) controles, `rounded-xl` (16) cards. Sombras: `shadow-card`, `shadow-pop`, `shadow-float`.

## Componentes (`src/components/ui`)
`Button` (variants: primary, inverse, outline, ghost, subtle, danger, ai, link; sizes sm/md/lg/icon), `Input`, `Textarea`, `Select` (nativo estilizado), `Field` (label + erro + hint), `Checkbox`, `Card/CardHeader/CardBody`, `Badge` (tones: neutral, pink, purple, yellow, green, red, dark; `dot`), `Table/THead/TBody/TR/TH/TD`, `Dialog/DialogContent`, `Dropdown*`, `EmptyState`, `ErrorState`, `Skeleton`, `TableSkeleton`, `RouteTabs`.
App: `PageHeader`, `Kpi`, `Flash` (toasts via `?ok=`/`?erro=`), `ConfirmButton` (diálogo de confirmação para ações destrutivas).

```tsx
<PageHeader title="Estoque" description="Saldo em tempo real" actions={<Button><Plus /> Movimentar</Button>} />
<Badge tone="yellow" dot>Repor</Badge>
<EmptyState icon={<Boxes />} title="Nenhum produto" description="Cadastre produtos..." />
```

## Gráficos
Recharts com `var(--chart-1)` (rosa) e `var(--chart-2)` (roxo) — paleta validada para daltonismo/contraste (claro `#FF168D/#852BDE`, escuro `#FF3FA0/#A66BF0`). Grade `var(--chart-grid)`, eixos `var(--chart-axis)`. Sempre: legenda para ≥2 séries, tooltip, `role="img"` + `aria-label`, tabela `sr-only`, estado vazio. Uma escala Y só. Referência: `src/components/charts/cashflow-chart.tsx`.

## Regras de qualidade
- Toda tela: loading (`loading.tsx`/`Skeleton`), vazio (`EmptyState` com ação), erro (`error.tsx`/`ErrorState`).
- Hierarquia: título 22–24px `tracking-[-0.02em]`; corpo 13–14px; rótulos de tabela 11.5px uppercase.
- Sem emojis, sem gradientes genéricos, sem dados/logos/depoimentos inventados.
- Responsivo a 375px sem scroll horizontal (tabelas rolam dentro do card).

## Validação
- [ ] Screenshot claro e escuro, 1440 e 390px (Playwright, `deviceScaleFactor: 1` para inspeção)
- [ ] Contraste de texto ≥ 4.5:1; foco visível (`:focus-visible` rosa)
- [ ] Nenhum hex solto em componentes de app (exceto sidebar escura e marca)
