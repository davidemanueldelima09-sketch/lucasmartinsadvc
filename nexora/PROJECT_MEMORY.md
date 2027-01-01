# PROJECT_MEMORY — NEXORA

Memória técnica durável. Sem segredos.

## Preferências e padrões
- Interface 100% pt-BR, tom direto e profissional; sem emojis, sem depoimentos/logos inventados.
- Visual: preto/branco estrutural; rosa `#FF168D` = ação primária/destaque; roxo `#852BDE` = somente IA e recursos especiais; amarelo `#FFE500` = alertas/indicadores; neutros sem matiz azul. Fonte Geist (sans/mono). Sidebar escura fixa (248px).
- Paleta de gráficos validada (CVD/contraste) com o validador da skill dataviz: claro `--chart-1 #FF168D` / `--chart-2 #852BDE`; escuro `#FF3FA0` / `#A66BF0`. Cinza puro falha no piso de croma — não usar como série.
- Dinheiro em `numeric(14,2)`; formatação com `src/lib/utils/format.ts` (`money`, `date`, `docNumber`).
- Números de documento por organização via `document_sequences` + trigger (`PED-00001`, `ORC-`, `CMP-`, `OP-`, `OS-`).

## Padrões de código
- Página de cadastro simples = entrada em `src/lib/resources/registry.ts` (sem novo componente).
- Operação que mexe em várias tabelas = RPC `SECURITY DEFINER` com `_require_permission` (ex.: `confirm_order`).
- Server actions retornam via `redirect(path?ok=...|erro=...)`; o componente `Flash` converte em toast.
- Datas/horas "agora" em componentes: usar helpers `daysSince`, `daysUntil`, `isoDateOffset` (regra `react-hooks/purity`).
- Formulários RHF: usar `useWatch` (não `watch`) por compatibilidade com React Compiler.

## Problemas resolvidos
- **Campos vazios enviados como `null` anulavam defaults do banco** (ex.: `orders.issued_on not null default current_date`) → no insert, `saveResource` remove chaves `null`; erro 23502 mapeado para "Preencha os campos obrigatórios".
- **React 19 reseta formulários após action** → `FormState.values` devolve os valores enviados e o grid é remontado com eles.
- **Rate limit de cadastro (5/h por IP) bloqueia testes locais** quando vários agentes usam 127.0.0.1 → `delete from public.rate_limits` no banco local.
- `FORCE ROW LEVEL SECURITY` removido: funções `SECURITY DEFINER` pertencem a `postgres` (bypassrls) e precisam gravar.
- Teste de IDOR: o usuário de A não enxerga o id do cliente de B; o teste guarda o id previamente (`_ctx`).

## Configurações
- Supabase local: API `127.0.0.1:54321`, DB `54322` (chaves demo públicas no `.env.local`, gitignored).
- Contas de teste locais: superadmin `admin@nexora.test` (definido por `NEXORA_SUPERADMIN_EMAILS` no login).
- Trial: plano `pro`, 14 dias, sem cartão. Planos: start (rank 1), pro (2), business (3).

## Regras de produto
- Módulos núcleo sempre ativos; essenciais do segmento ativados no onboarding; recomendados/opcionais só com escolha explícita (consentimento); módulo acima do rank do plano é bloqueado no RPC.
- Assinatura só fica `active` com pagamento confirmado/recebido via webhook.
- IA: somente leitura, ferramentas fixas, cota mensal por plano (`plans.ai_messages_month`).

## 02/12/2026 — Supabase de produção compartilhado
O projeto `fivkekfnztaaexhvorgj` também hospeda o app Gestão 3D (tabelas `g3d_*`, site gestao-3d-iota.vercel.app). Contas criadas por ele aparecem em `auth.users`/`profiles` sem aceite e sem empresa. Conta do NEXORA = aceite dos Termos, membro de empresa ou superadmin (`src/lib/admin/nexora-users.ts`). Ao contar usuários, excluir `public.g3d_membros`.

- 18/12/2026: `redirect()` no layout `/app` durante a renderização de uma server action (ex.: login → `/app` → layout manda para `/app/bloqueado`) deixava o cliente em loop de GET `?_rsc=` (tela em branco). Solução: a action calcula o destino final com `panelRedirect()` e redireciona uma vez só.
