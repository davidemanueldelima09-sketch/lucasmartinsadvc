# CHANGELOG — NEXORA

## 01/01/2027
- Dependências: `npm audit fix` (só package-lock.json) leva glob a 15.0.21, minimatch a 11.0.33 e @sentry/nextjs a 11.30.0; `npm audit --omit=dev` com 0 alertas. Overrides do package.json inalterados.

## 31/12/2026
- Contraste: `--subtle` escurecido no tema claro (#5c6f81) e clareado no escuro (#8098ad), ≥ 4,5:1 sobre background, surface, surface-2/3 e sidebar. Barra lateral, preço por ano, regras do teste e aviso de bloqueio usam `text-muted`. Testes: `tests/unit/contrast.test.ts`, E2E "preço por ano em /planos".

## 30/12/2026
- Cadastro de cliente/paciente curto: campos com `more` ficam em "Mais dados" (`ResourceForm`; aberto na edição ou se houver erro), `showWhen` mostra "Nome fantasia" só para pessoa jurídica (ou se já houver valor salvo) e `module` tira "Campanha" do formulário e da gravação sem o módulo Marketing (`fieldsForModules`). Em nichos que atendem pessoas (`nicheServesPeople`), rótulo "Nome" e Tipo "Pessoa física". "Novo cliente" do pedido usa o termo do nicho. Testes: `tests/unit/customer-form.test.ts`, E2E "agenda".

## 27/12/2026
- Pedido, orçamento e compra: "Novo produto" ao lado do seletor de itens (`QuickProductDialog`, action `quickCreateProduct`, exige `catalog.write`; preço de venda em vendas, custo em compras) e o item já vem selecionado. "Confirmar pedido" fica desativado sem itens; rótulos visíveis no formulário de item (`src/components/business/add-item-form.tsx`). Testes: `tests/unit/quick-product.test.ts`, E2E "pedido sem produto cadastrado".

## 26/12/2026
- Nichos: passos e explicações que usam Pessoas (equipe) e Serviços (agenda, OS) declaram `module: "people"`/`"services"` em `src/lib/niches.ts` e somem do painel, do onboarding e de Plano e cobrança quando a empresa não tem o módulo. No passo Módulos, Pessoas já vem marcado quando o plano inclui e o nicho cita a equipe (`nicheUsesPeople`, `keysInPlan` em `moduleChoices`); fora do plano não vira aviso de upgrade. Testes: `tests/unit/niches.test.ts`, E2E "dentista" (Pro e Start).

## 25/12/2026
- Site: o aviso de cookies (`src/components/site/cookie-notice.tsx`) deixou de flutuar sobre a página e virou uma faixa de 1 linha no fluxo, acima do cabeçalho; antes cobria "Testar grátis" e "Planos" da home na primeira visita. "Começar grátis" aparece também no cabeçalho do celular. Testes: E2E "aviso de cookies não cobre os botões da home" (4 tamanhos) e "fecha e não volta".

## 24/12/2026
- Novo pedido mais rápido: `newRecordDefaults()` (`src/lib/resources/defaults.ts`) preenche, só na criação, datas com `defaultToday` e relações com `preselectSingle` quando há uma única opção; usado em Emissão e Depósito de saída de `vendas/pedidos`. Vencimento ganhou a dica "Vazio = data de emissão". Testes: `tests/unit/resource-defaults.test.ts`, E2E "ciclo comercial".

## 23/12/2026
- Nichos: passos e explicações de fornecedores/compras declaram `module: "purchasing"` em `src/lib/niches.ts` e somem do painel, do onboarding e de Plano e cobrança quando a empresa não tem Compras. Distribuidoras e Indústrias tiveram o item misto separado em dois. Testes: `tests/unit/niches.test.ts`, E2E "padaria no teste Start".

## 19/12/2026
- BUG títulos do site invisíveis no Chrome: `MaskReveal` (`src/components/site/site-effects.tsx`) observa a entrada na tela (`useInView`) num wrapper sem clip-path e anima só o conteúdo interno; antes o `whileInView` ficava no próprio elemento recortado (`inset(0 0 100% 0)`), que o Chromium nunca dava como visível. Teste: E2E "títulos com máscara aparecem no Chrome (/planos e home)".

## 18/12/2026
- BUG tela em branco ao entrar com teste vencido: o login (server action) agora redireciona direto ao destino final (`/app/bloqueado`, `/onboarding/pagamento` ou `/onboarding/modulos`) via `panelRedirect()` em `src/lib/auth/context.ts`, também usado pelo layout do painel; antes, o redirect do layout dentro da action deixava o navegador refazendo GET /app/bloqueado em loop. Testes: `tests/unit/panel-redirect.test.ts`, E2E "login com teste vencido mostra Assinar para continuar".

## 16/12/2026
- Onboarding no celular: "Endereço de acesso" (subdomínio) saiu do cadastro — o endereço é gerado pelo nome (`slugFromName`, com sufixo se já existir); barra fixa do passo Módulos responsiva; indicador de passos compacto. Testes: `tests/unit/slug.test.ts`, `tests/e2e/onboarding-mobile.spec.ts`.

## 11/12/2026
- Nicho x plano: `nicheForModules()` filtra destaques, atalhos, primeiros passos e explicações do nicho pelos módulos disponíveis (passos podem declarar `module`); painel, onboarding e Plano e cobrança usam a versão filtrada. Onboarding/Módulos mostra aviso (`PlanGapNotice`) quando um módulo essencial exige plano acima do atual, com link para "Assinar o <plano>".

## 10/12/2026
- Dependências: `overrides` de `unzipper` (^0.12.5) e `glob` (^15.0.3, em `archiver-utils` e `@sentry/bundler-plugins`) — `npm audit` 0 alertas (Zip Slip do unzipper, glob e minimatch); exceljs 4.4.0 mantido.

## 05/12/2026
- Pedido, orçamento, contrato e OS: botão "Novo cliente" ao lado do campo Cliente (cadastro rápido com nome, "Consumidor final" e telefone; já vem selecionado). Migration 20261205000001 (policy `customers_quick_insert`: sales.write/services.write incluem cliente sem o CRM) aguarda aplicação em produção; até lá, sem CRM a mensagem orienta ativar o CRM.

## 04/12/2026
- Plano e cobrança: "Contratar plano" vem primeiro para quem ainda não paga e os links do bloqueio/faixa levam a #contratar; explicação do nicho no fim; aba ativa centralizada no celular; teste vencido mostra "Teste encerrado" sem "Cancelar assinatura".

## 03/12/2026
- Itens de plano sem promessa que o sistema não cumpre (migration 20261203000001, aguarda aplicação em produção); /contato sem "suporte dentro da plataforma"; /planos só mostra "Módulos especializados por segmento" se o banco ainda tiver o item.

## 02/12/2026
- Superadmin: métricas e lista de usuários contam só contas do NEXORA (Supabase compartilhado com outro app).

## [0.2.5] — 2026-12-01
### Adicionado
- Prospecção: pedido ao OpenStreetMap no formato que os operadores exigem (POST, User-Agent com o site, Referer) para evitar o HTTP 406; servidores consultados em paralelo (vale a primeira resposta) e servidor que responde 406 fica 30 min sem ser consultado (insistir leva a bloqueio de IP).
- Prospecção: a página abre na hora e a busca roda em segundo plano (server action), com contador, limite total de 50 s, até 4 servidores de mapas e detalhes do erro por servidor — antes, uma busca lenta derrubava a página ("conexão perdida").
- Prospecção: corrigido "Busca recusada (HTTP 406)" — o pedido ao Overpass usava `Accept: application/json`, que o servidor principal recusa; agora pede qualquer tipo e, se um servidor recusar ou falhar, tenta os espelhos (kumi.systems, private.coffee).
- **Superadmin → Prospecção** (`/admin/prospeccao`): busca empresas por segmento (23 segmentos, incl. escritórios de contabilidade) em qualquer estado ou cidade do Brasil, com dados públicos do OpenStreetMap (API Overpass, grátis, sem chave). Mostra telefone (WhatsApp/celular/fixo), site, e-mail e Instagram quando o estabelecimento publicou; filtros "só com telefone", "esconder redes" e "esconder já contatados"; mensagem modelo editável com `{empresa}`/`{cidade}`; botão que abre o WhatsApp com o texto pronto (um por vez, nada é enviado automaticamente); exportação CSV. Resultado em cache por 1 dia; limite de 30 buscas a cada 10 min por superadmin.

## [0.2.4] — 2026-11-30
- Cadastro: o plano escolhido no site (`/cadastro?plano=&ciclo=`) chega pré-selecionado no passo "Como você quer começar?" (selo "Plano que você escolheu", ciclo certo, botões em destaque só nele), também pelo link de confirmação do e-mail (`/onboarding/plano?plano=&ciclo=&assinar=`).

## [0.2.3] — 2026-11-30
### Alterado
- Vocabulário do nicho no sistema todo: dentistas e outros nichos de saúde veem **Pacientes** (alunos, tutores… nos outros) no menu, na lista, no cadastro, nas colunas e campos "Cliente" de todos os cadastros e na ficha. `localizeCustomer()` em `src/lib/niches.ts`; `niche` passou a vir no contexto da empresa.

## [0.2.2] — 2026-11-30 — Correções da varredura completa
### Corrigido
- **Agenda e ordens de serviço quebravam** ("Algo deu errado") ao enviar o formulário com data vazia ou inválida (RangeError ao reexibir o campo).
- **Horários deslocados em 3 horas**: o formulário enviava a hora local sem fuso e o servidor (UTC) a gravava como UTC; e a exibição de data/hora no servidor também usava UTC. Agora o navegador envia o instante com fuso, o servidor assume Brasília quando não há fuso e toda exibição usa America/Sao_Paulo.
- **"Hoje" virava amanhã depois das 21h**: contas que vencem hoje apareciam como vencidas à noite e a baixa de pagamento sugeria a data de amanhã. `todayISO()` agora usa o fuso de Brasília.
- **Módulos do nicho**: os módulos que o nicho precisa (ex.: Produção para Indústria) apareciam como essenciais mas não vinham marcados no onboarding.
### Testes
- Unitário `datas-fuso.test.ts`; E2E `agenda.spec.ts` (formulário vazio valida; consulta às 10:00 continua às 10:00).

## [0.2.1] — 2026-11-30
### Adicionado
- **Histórico dos agentes** (`/admin/agentes/historico`): linha do tempo por dia com início do turno, ida para descanso, commits com arquivos adicionados/editados/excluídos/renomeados, mudanças no banco, publicações e erros; filtro por agente; resumo dos últimos 7 dias.
- `scripts/agente.mjs` (`inicio` / `evento` / `fim`): os agentes registram o turno; no `fim` os commits do turno viram eventos com a lista de arquivos.
- Migration `20261130000003_agent_log_detalhado.sql` (colunas `tipo`, `ref`, `detalhes`; funções `agent_inicio`/`agent_fim` só para o serviço). Teste de banco `008_agent_log.sql`.

## [0.2.0] — 2026-11-30
### Adicionado
- **Nichos de negócio** (`src/lib/niches.ts`): 25 nichos (dentistas, pediatras, clínicas, psicólogos, fisioterapia, estética, veterinários, salões, barbearias, restaurantes, lanchonetes, padarias, mercados, lojas, materiais de construção, distribuidoras, serviços, agências, academias, oficinas, indústrias, construtoras, escolas, eventos, transportadoras).
- Cadastro: "Qual é o seu negócio?" escolhe o nicho (o segmento vem junto); "Meu negócio não está na lista" mantém a escolha por segmento.
- Painel por nicho: selo "Painel para …", atalhos do nicho, primeiros passos, vocabulário (Pacientes, Alunos, Tutores, Fretes…) e "Próximos na agenda" para nichos com agenda.
- Na compra (pagamento, assinatura) e na escolha de módulos: "Como vai funcionar o painel do seu …" (`NichePanelPreview`).
- Módulos usados pelos atalhos do nicho entram como essenciais no onboarding.
- Site: `/segmentos/<nicho>` (25 páginas estáticas) e lista de nichos em `/segmentos`.
- Migration `20261130000001_organization_niche.sql` (coluna `organizations.niche`, formato validado; RLS existente).
- **Sede dos agentes no superadmin** (`/admin/agentes`): a empresa de agentes em 3D (three.js), com status real lido de `agent_status`/`agent_log` (migration `20261130000002_agent_status.sql`, leitura só para superadmin). Atualiza a cada 30 s.
- Testes: unitário `niches.test.ts`, banco `007_agent_status.sql`, E2E `agents.spec.ts`;, banco `006_niche.sql`, E2E `niches.spec.ts`; `access.spec.ts` e `helpers.ts` atualizados ao novo cadastro.

## [0.1.0] — 2026-11-28
### Adicionado
- Banco multi-tenant (7 migrations): RLS em todas as tabelas, RBAC por papel, FKs compostas, auditoria, RPCs transacionais, dados de referência (planos Start/Pro/Business, 23 módulos, 11 segmentos, recomendações).
- Autenticação Supabase com rate limit; onboarding por segmento; subdomínios por empresa; troca de empresa.
- Design system (tokens claro/escuro, componentes), shell do painel, site institucional completo.
- Motor de recursos genérico e módulos CRM, Vendas, Financeiro (DRE), Estoque, Compras, Produção, Serviços, Pessoas, Tarefas, Marketing, Relatórios (XLSX/PDF).
- Configurações: empresa, módulos por plano, usuários/convites/papéis, auditoria, perfil.
- Asaas: assinaturas, checkout hospedado, webhook idempotente, cupons, upgrade/downgrade/cancelamento.
- Superadmin com métricas SaaS (MRR, ARR, churn, inadimplência, consumo de IA).
- NEXORA AI (chat com ferramentas somente leitura e cota por plano).
- Testes: 29 asserções SQL, 70 unitários. Documentação, skills do projeto, `.mcp.json`, CI.
### Corrigido
- Inserção com campos vazios anulando defaults do banco; perda de valores do formulário após erro.

## 2026-11-29
- Site: botão "Assinar agora" nos planos (cadastro → onboarding → pagamento).
- Site: paleta azul bebê/branco/rosa; nova abertura interativa por segmento (sem 3D); novas aberturas das páginas internas.
- Painel: paleta azul bebê/branco/rosa, barra lateral clara, IA em azul.
- NEXORA AI removida do produto (painel, site, superadmin, planos, banco).
- Site: abertura cinematográfica com o painel animado ao fundo e zoom ao rolar; seções entram com zoom.
- Site: novas fontes (Sora, Fraunces, Plus Jakarta Sans) e títulos em peso 700.
- Site: abertura com vídeo do produto de ~1 min (13 cenas) em tela cheia e sequência de zoom/giro ao rolar.
- Site: barra de progresso, cabeçalho que some ao descer, títulos com máscara, brilho que segue o mouse, faixas de módulos com velocidade da rolagem, bolhas em parallax, botões com brilho, borda animada no plano em destaque, letreiro do rodapé letra a letra e transição entre páginas.
- Painel: transição entre telas, blocos e linhas entrando em sequência, números dos indicadores animados, menu com marcador deslizante, diálogos com zoom, botões com aperto e brilho, sino que balança com novidades e estados vazios flutuando.
- Legal: prova de aceite, termos/privacidade completos, aviso de cookies, dados da empresa no rodapé, declaração de maioridade e correção de afirmações de marketing.
- Segurança: bloqueio no banco para assinatura vencida e módulos fora do plano, avaliação única, 2FA (TOTP), funções restritas, aceite obrigatório, senhas fortes, 0 vulnerabilidades.
- Cobrança: botão de desistência em até 7 dias com reembolso automático.
- Programa de indicação e parceiros: link `/r/código`, aba Indique e ganhe, painel `/parceiro`, página `/parceiros`, gestão em `/admin/parceiros`; migration 000004 (aplicada em produção); testes SQL 005 e E2E.
- Repasse automático de comissões via PIX (Asaas), dia 10, com trava anti pagamento em dobro; migration 000005 em produção.
- Teste grátis por plano (7/3/1 dias), opção assinar agora com pagamento antes do painel, painel bloqueado ao fim do teste; reconciliação de repasses cancelados no Asaas; migration 000006 em produção.
- Parceiros 100% automáticos: aprovação na hora, mês grátis automático, validação automática de saque no Asaas; migration 000007 em produção.
