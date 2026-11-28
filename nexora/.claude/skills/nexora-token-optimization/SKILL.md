---
name: nexora-token-optimization
description: Estratégia de economia de contexto/tokens ao trabalhar no NEXORA com Claude Code. Use no início de sessões longas, antes de explorar o código, ao delegar a agentes ou quando o contexto estiver grande.
---

# Economia de tokens no NEXORA

## Início de sessão
1. Ler `CLAUDE.md` e `PROJECT_STATUS.md` (curtos). `PROJECT_MEMORY.md`/`DECISIONS.md` só se necessário.
2. `git log --oneline -10` e `git diff --stat` em vez de reler arquivos.

## Localizar antes de ler
- `Grep`/`Glob` para achar o símbolo; `Read` com `offset/limit` no trecho.
- Mapas prontos: `ARCHITECTURE.md` (pastas), `DATABASE.md` (tabelas/RPCs), `src/lib/resources/registry.ts` (cadastros), `src/lib/navigation.ts` (rotas).
- `database.types.ts` tem ~1.900 linhas: busque a tabela com Grep, não leia inteiro.
- Migrations são longas: Grep por `create table public.<nome>` ou `function public.<nome>`.

## Contexto por módulo
Trabalhando no módulo X, carregue apenas: entrada do registry de X, a página/ação de X, a migration da tabela (trecho), os testes de X e a skill da área.

## Não repetir
- Não reler arquivo sem mudança; não repetir pesquisas já registradas em `SKILLS_REGISTRY.md`/`MCP_REGISTRY.md`.
- Resultados de testes: registrar números em `PROJECT_STATUS.md` em vez de rerodar só para relatar.

## Agentes
Delegar pesquisa independente (docs externas, auditorias amplas) a subagentes com escopo de arquivos explícito e sem sobreposição; consolidar o resumo.

## Relatórios compactos
Durante o trabalho, reportar só: o que foi feito, arquivos principais, testes, problemas, próximos passos.

## Nunca economizar em
Testes de segurança/RLS, validação no servidor e verificação visual de telas.
