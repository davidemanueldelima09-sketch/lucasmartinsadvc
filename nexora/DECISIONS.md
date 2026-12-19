# DECISIONS — registro de decisões arquiteturais (ADR)

## ADR-001 Next.js 16 com `proxy.ts`
- **Contexto/Problema:** SaaS com SSR, server actions e subdomínios; versão atual do Next é 16.
- **Alternativas:** Next 15 (APIs conhecidas, porém em manutenção); SPA + API separada.
- **Decisão:** Next 16.4 App Router; `src/proxy.ts` (substitui `middleware`, que está deprecado).
- **Justificativa:** versão estável corrente, React 19.3, Turbopack padrão.
- **Consequências:** APIs de request assíncronas (`await params/cookies/headers`); consultar `node_modules/next/dist/docs`.

## ADR-002 RLS + `has_permission` como fonte da verdade
- **Problema:** isolamento absoluto entre milhares de empresas na mesma base.
- **Alternativas:** schema por tenant; banco por tenant; filtro só na aplicação.
- **Decisão:** tabela compartilhada com `organization_id` + RLS em 100% das tabelas; políticas chamam `has_permission(org, 'area.acao')` (security definer, estável).
- **Justificativa:** escala para milhares de tenants sem migrações N×; erro na aplicação não vaza dados.
- **Consequências:** toda tabela nova precisa de políticas + teste SQL; custo de função por linha (mitigado por índices).

## ADR-003 FKs compostas contra IDOR
- **Problema:** RLS filtra leitura, mas um insert poderia apontar para id de outro tenant.
- **Decisão:** `unique (organization_id, id)` nos pais e FKs `(organization_id, fk_id)`; `ON DELETE SET NULL (col)` (PG15+).
- **Consequências:** referências cruzadas falham com 23503; testado em `supabase/tests/001`.

## ADR-004 RPC `SECURITY DEFINER` com checagem explícita para operações multi-tabela
- **Problema:** confirmar pedido mexe em pedidos, itens, estoque, financeiro e cliente de forma atômica, com permissões diferentes por tabela.
- **Alternativas:** várias chamadas da aplicação (não atômico); `SECURITY INVOKER` (exigiria finance.write para vender).
- **Decisão:** funções definer com `_require_permission(org, perm)` na primeira linha, `search_path=''`, `revoke from public`.
- **Consequências:** regra de negócio no banco, testável em SQL; cuidado redobrado em code review.

## ADR-005 Motor de recursos genérico
- **Problema:** ~30 cadastros com o mesmo padrão (lista, busca, formulário, validação).
- **Decisão:** registro declarativo (`src/lib/resources/registry.ts`) gerando lista, formulário e schema Zod.
- **Consequências:** novo cadastro = uma entrada; telas complexas (documentos com itens) continuam dedicadas.

## ADR-006 Dados de referência em migrations
- **Decisão:** permissões, papéis, planos, módulos, segmentos e recomendações em `..._reference_data.sql` (não em `seed.sql`).
- **Justificativa:** são necessários em produção e versionados com o schema.

## ADR-007 Webhook Asaas persist-first + idempotência por id do evento
- **Decisão:** validar `asaas-access-token` (timing-safe) → inserir em `asaas_webhook_events` (`event_id` único) → processar → marcar `processed/failed/ignored`. Duplicado → 200 sem reprocessar. Falha ao persistir → 500 (Asaas reenvia). Falha ao processar → 200 + evento `failed`, reprocessável no superadmin.
- **Consequências:** nenhum evento perdido; reprocessamento seguro.

## ADR-008 Checkout hospedado do Asaas
- **Decisão:** cobrança via assinatura Asaas e `invoiceUrl` hospedado; o NEXORA nunca recebe dados de cartão.
- **Justificativa:** reduz escopo PCI. **Consequência:** experiência de pagamento sai do domínio.

## ADR-009 IA somente leitura com allowlist de ferramentas
- **Decisão:** 8 ferramentas TypeScript fixas, inputs Zod, consultas com o cliente RLS do usuário filtrando `organization_id`; sem SQL gerado; mensagens/uso gravados com service role **após** verificar dono da conversa e organização.
- **Consequências:** perguntas fora das ferramentas são recusadas; texto do banco tratado como dado (anti prompt-injection).

## ADR-010 Rate limiting no Postgres
- **Alternativas:** Redis/Upstash; memória do processo.
- **Decisão:** `check_rate_limit(key, max, window)` com janela fixa em tabela — funciona entre instâncias serverless sem infra extra.
- **Consequências:** falha fechada em rotas sensíveis; limpeza oportunista. Reavaliar Redis em alto volume.

## ADR-011 Trial no plano Pro sem cartão
- **Decisão:** `create_organization` cria assinatura `trialing` no plano `pro` por `trial_days` (14).
- **Consequências:** job diário `expire_subscriptions()` via Vercel Cron (`/api/cron/expire-subscriptions`, protegido por `CRON_SECRET`).

## ADR-012 Gating de módulos por rank do plano
- **Decisão:** `modules.min_plan_rank` × `plans.rank`; validado em `set_organization_modules` (RPC) e na UI; RLS por permissão, módulo verificado na aplicação (`requireModule`).
- **Consequências:** downgrade desativa módulos fora do plano (sem apagar dados).

## 2026-11-29 — Site público em azul bebê, branco e rosa
A pedido do dono, o site público e as telas de login/cadastro trocaram o preto por azul bebê (`.site-sky`, `.site-sky-flat`, tokens `sky-*` e texto `navy` em `globals.css`). Roxo e amarelo saem do site (IA vira azul `#1c6ea4`/`#4aa8e0` via variáveis sob `.site-root`). O painel `/app` mantém preto/branco/rosa; a prévia do produto no site continua fiel ao painel.

## 2026-11-29 — Nova abertura do site (sem 3D) e painel em azul bebê
O "N" 3D (three/R3F) foi removido junto com as dependências. A abertura da página inicial virou uma vitrine interativa (`src/components/site/hero-studio.tsx`): o visitante escolhe o segmento e os cartões mostram os módulos essenciais/recomendados reais do banco, um feed e uma pergunta à IA (exemplos ilustrativos, rotulados). As páginas internas usam `PageIntro` com selo girando e a palavra-chave gigante em contorno. O painel adotou a mesma paleta: tokens neutros azulados, barra lateral azul bebê, IA em azul, texto azul-marinho; modo escuro em azul-marinho.

## 2026-11-29 — NEXORA AI removida
O dono decidiu retirar a IA (custo por uso da API). Código, rotas, telas, dependência `@anthropic-ai/sdk`, skill `nexora-ai` e textos do site/planos removidos; migration `20261129000001_remove_ai.sql` remove o módulo, a permissão `ai.use` e os textos de plano. Tabelas `ai_*` e colunas `plans.ai_messages_month` / `organization_settings.ai_enabled` mantidas sem uso (dados antigos/LGPD).

## 2026-11-29 — Abertura cinematográfica
A página inicial abre com `HeroFilm` (src/components/site/hero-film.tsx): título sobre um "filme" do painel feito em HTML/motion (`product-film.tsx`, canvas virtual 1280×800 escalado, sem arquivo de vídeo) que, ao rolar, endireita e dá zoom até ocupar a tela. Seções seguintes entram com `ZoomSection`. A vitrine por segmento (`HeroStudio`) virou a seção "sob medida".

## 2026-11-29 — Fontes do site
Site e login/cadastro: títulos em Sora (700), destaques em Fraunces itálico (SOFT/WONK) e texto em Plus Jakarta Sans — via @fontsource-variable, hospedadas no próprio site. O painel continua em Geist.

## 2026-11-29 — Vídeo longo na abertura
`product-reel.tsx`: 13 cenas (~64 s) com câmera (zoom/pan), cursor, legendas e barra de progresso clicável, cobrindo painel, funil, clientes, orçamento→pedido, financeiro/DRE, estoque, compras, produção, agenda, tarefas/metas, marketing, relatórios e segurança. `HeroFilm` começa com o vídeo em tela cheia; a rolagem faz zoom-in, giro 3D com a frase, recuo do vídeo e "Tudo conectado." em zoom antes das seções.

## 2026-11-29 — Conformidade legal
Aceites gravados em `legal_acceptances` (documento, versão, data, IP, navegador) no cadastro e na contratação (checkbox obrigatório com resumo: renovação automática, cancelamento e arrependimento de 7 dias — art. 49 CDC, decisão de segurança jurídica). Termos e Política reescritos (LGPD, Marco Civil, CDC, Decreto 7.962/2013) com suboperadores, transferência internacional (EUA), cookies e cláusulas de operador. Dados da empresa via variáveis `NEXT_PUBLIC_LEGAL_*` (nunca inventados). Removidas afirmações sem lastro: backups/restauração testada, exportação CSV, métricas de marketing e "oportunidade vira pedido".

## 2026-11-29 — Segurança anti-burla e arrependimento automático
Regras de assinatura, módulos por plano, avaliação única e 2FA aplicadas no banco (não só na interface). Desistência em 7 dias com estorno automático via Asaas (botão em Plano e cobrança, `withdrawSubscription`), elegível só para o primeiro pagamento da empresa.

## 2026-11-29 — Programa de indicação e parceiros
Canal de aquisição escolhido: indicação (cliente ganha 1 mês grátis quando a indicada paga; indicada ganha 30 dias de avaliação) e contadores parceiros (20% recorrente, aprovação manual, pagamento via PIX por fora até o dia 10). Toda regra fica no banco (`attach_referral`, triggers em `payment_transactions`): anti auto-indicação, comissão única por pagamento, estorno cancela comissão pendente. Tabelas só leitura para usuários; `attach_referral` só pelo servidor (service_role) logo após o onboarding. Mês grátis concedido pelo superadmin (adia cobrança pendente e próximo vencimento no Asaas, ou estende a avaliação).

## 2026-11-29 — Repasse automático de comissões (PIX via Asaas)
Ligado a pedido do dono (`PARTNER_PAYOUT_ENABLED=1`, teto `PARTNER_PAYOUT_MAX=1000`). Cron dia 10 (`/api/cron/partner-payouts`). Só comissões com 30+ dias e pagamento ainda confirmado. Repasse travado no banco (`claim_partner_payout`) antes da transferência; a transferência nunca é repetida automaticamente (timeout = "conferir no Asaas"). Troca de chave PIX volta o parceiro para análise.

## 2026-11-29 — Teste grátis por plano, "assinar agora" e painel bloqueado
Decisão do dono: teste grátis de 7 dias (Start), 3 (Pro) e 1 (Business), sem cartão. No início o cliente escolhe testar ou assinar já. Assinar já: empresa nasce `pending` e o painel só abre com pagamento confirmado (módulos depois do pagamento). Fim do teste, cancelamento ou atraso > 7 dias: painel bloqueado (`/app/bloqueado`) — só ficam abertos Plano e cobrança, Meu perfil e Privacidade (exportar/excluir, LGPD). O banco continua impedindo gravação; o bloqueio de tela usa o caminho enviado pelo proxy (`x-nexora-path`). Indicação passou a dar +7 dias de teste (antes 30 dias no total). Repasses PIX exigem autorização do dono no Asaas; transferências canceladas lá são reconciliadas (comissão volta a pendente).

## 2026-11-29 — Programa de parceiros 100% automático
A pedido do dono: parceiro aprovado na hora (encerrado pelo superadmin volta para análise manual); mês grátis concedido pelo cron diário 8 dias após a indicada pagar, se ela continuar ativa; repasses PIX aprovados automaticamente pelo webhook de validação de saque do Asaas (`/api/webhooks/asaas-transfer`, token `ASAAS_TRANSFER_VALIDATION_TOKEN`), que aprova só repasses criados pelo sistema, uma vez cada, e recusa todo o resto. Proteções no lugar da aprovação manual: chave PIX nova/trocada só recebe após 7 dias; comissão só após 30 dias; teto de R$ 1.000 por repasse.


## ADR — Prospecção com OpenStreetMap (01/12/2026)
- **Contexto:** o dono quer procurar empresas de todo o Brasil para divulgar o NEXORA.
- **Decisão:** página no superadmin que consulta a API Overpass (OpenStreetMap) no servidor, sem gravar nada no banco; marcação de "contatado" e mensagem modelo ficam no navegador (localStorage).
- **Justificativa:** gratuito e sem conta/chave nova (Google Places cobra por busca e exige cartão → precisaria de aprovação); só traz dados que o estabelecimento publicou no mapa; sem migration nem tabela de dados de terceiros (LGPD mais simples).
- **Consequências:** a cobertura varia por cidade (cidades grandes têm mais telefones). Nada é enviado automaticamente: o superadmin abre cada conversa no WhatsApp. Se um dia quiser mais cobertura, plugar Google Places como segunda fonte (custo → aprovação do dono).

## ADR — Nichos no código, não no banco (30/11/2026)
- **Contexto:** o dono quer que o NEXORA sirva cada nicho (dentistas, pediatras, restaurantes, mercados…) e que o painel se adapte.
- **Decisão:** a lista de nichos, o vocabulário, atalhos e textos ficam em `src/lib/niches.ts`; o banco guarda só `organizations.niche` (slug). Cada nicho aponta para um segmento existente, que continua definindo os módulos recomendados.
- **Justificativa:** textos e atalhos mudam com frequência e precisam de revisão de código e teste; sem tabela nova de tenant, sem RLS nova.
- **Consequências:** o painel lê o nicho numa consulta separada e cai no modo genérico se a coluna não existir (deploy antes da migration não quebra). Só descrever o que o sistema faz hoje.
