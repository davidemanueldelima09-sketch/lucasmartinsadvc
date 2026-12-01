# Diário da empresa

Uma linha por execução: `AAAA-MM-DD HH:MM · Agente · o que fez (ou "descansou: nada a fazer")`.

- 2026-11-29 19:50 · Fundação · empresa criada: 7 agentes, quadro e regras.
- 2026-11-29 19:55 · Fundação · contratados Conteúdo e SEO, Design e Experiência, Jurídico e Conformidade (10 agentes no total).
- 2026-11-29 22:15 · Sucesso do Cliente · nenhum cliente precisando de contato (0 pedidos novos, 0 onboardings parados, 0 testes acabando em 48h, 0 pagamentos pendentes); feitos os modelos de mensagem em empresa/clientes/modelos.md.
- 2026-11-30 01:16 UTC · Sucesso do Cliente · descansou: nenhum cliente precisando de ajuda
- 2026-11-29 19:52 · Sucesso do Cliente · nenhum cliente precisando de ajuda; modelos de mensagem prontos (clientes/modelos.md); boas-vindas opcional para Empresa do dico; teste dela ficou com 14 dias (Pro = 3) — anotado para o David.
- 2026-11-29 19:53 · Sucesso do Cliente · descansou: nenhum cliente precisando de ajuda (nova checagem, sem mudanças).
- 2026-11-29 21:50 · Engenharia (a pedido do David) · nichos: cadastro por nicho, painel por nicho, explicação na compra e 25 páginas de nicho; testes verdes; aguardando migration + deploy.
- 2026-11-30 04:30 · Engenharia · P1 plano pré-selecionado no cadastro (URL + link do e-mail), com testes; bateria toda verde; deploy NÃO feito porque o branch inclui os nichos que aguardam a migration do David.
- 2026-11-30 07:55 · Qualidade e Segurança · tsc, lint, test:db (8/8) e E2E (42/42) verdes; unitários verdes só com .env.local — aberto BUG P1 (partner-payouts quebra sem chave em vez de pular). Produção ok: deploy READY, 0 erros de webhook em 24h, webhook NEXORA ativo, npm audit 0, alertas do Supabase iguais à linha de base.
- 2026-11-30 07:50 · Diretor · números: 2 usuários (1 novo), 2 empresas, 1 em teste (Empresa do dico, Pro até 13/12), 0 pagantes, MRR R$ 0, saldo Asaas R$ 2,02; Instagram: Reel interativo e 1º story publicados, métricas ainda sincronizando. Quadro reorganizado; foco da semana: primeiros clientes pagantes (Vendas + Instagram).
- 2026-11-30 08:30 · Marketing · agenda completa até 31/12 (feed, stories, Reels); métricas do Metricool ainda sincronizando (perfil novo); feito o carrossel "5 erros que travam a pequena empresa" (06/12); contagem do Reel interativo fica para a próxima semana.
- 2026-11-30 09:14 · Sucesso do Cliente · descansou: nenhum cliente precisando de ajuda (0 contatos novos, 0 onboarding parado, 0 testes acabando em 48h — Empresa do dico vai até 13/12 —, 0 pagamentos pendentes).
- 2026-11-30 17:35 · Financeiro · MRR R$ 0 (0 pagantes; Duex3d cortesia fora; Empresa do dico em teste Pro R$ 289 até 13/12), 0 comissões/repasses, saldo Asaas R$ 2,02; alertas: conta bancária Asaas PENDING e 4 cobranças vencidas antigas da Duex Store (R$ 50) → Aguardando David. Relatório em empresa/financeiro/2026-11-30.md.
- 2026-12-01 07:50 · Diretor · 3 usuários (1 novo, sem empresa e sem aceite de Termos → tarefa P1 Engenharia e Sucesso), 2 empresas, 1 em teste, 0 pagantes, MRR R$ 0, saldo R$ 2,02; Instagram: 2 seguidores, alcance 3. Quadro: duplicata removida, pedido ao David para divulgar o perfil na rede dele.
- 2026-12-01 12:15 UTC · Sucesso do Cliente · 1 cliente precisando de contato: usuário de 01/12 voltou hoje e segue sem empresa e sem aceite (e-mail pronto em clientes/2026-12-01.md, item em Aguardando David; detalhe somado à tarefa P1 da Engenharia); 0 contatos novos, 0 onboarding parado, 0 testes em 48h, 0 pagamentos pendentes; checagem de usuários sem empresa incluída.
- 2026-12-01 · Vendas · planilha de prospecção: 13 empresas com contato verificado no site oficial e mensagem wa.me pronta (6 sem contato verificado/fora do perfil), nova aba Contadores com 30 escritórios (28 com wa.me e mensagem da parceria 20%); textos corrigidos (teste grátis sem "14 dias", sem promessa de importação).
- 2026-12-01 · Engenharia · Prospecção no superadmin (/admin/prospeccao) a pedido do David: busca empresas por segmento em qualquer cidade/estado (OpenStreetMap), WhatsApp com mensagem pronta, filtros, "já contatados" e CSV; typecheck, lint, 91 unitários, 8/8 banco e 44/44 E2E verdes.
- 2026-12-01 · Engenharia · Prospecção publicada em produção (Vercel) com autorização do David; site no ar e /admin/prospeccao protegido por login.
- 2026-12-01 · Engenharia · Prospecção: corrigido erro HTTP 406 do servidor de mapas (cabeçalho Accept) e busca passa a tentar 3 servidores; publicado.
- 2026-12-01 16:30 · Jurídico e Conformidade · revisão mensal (juridico/2026-12.md): 3 promessas de plano sem lastro (módulos por segmento, subdomínio, suporte por e-mail) → P1 Engenharia; post 26 → P2 Marketing; Termos (arrependimento) e Privacidade (parceiros, indicação, cookies nx_ref/nx_start, prospecção) → advogado; dados legais ainda vazios na Vercel.
- 2026-12-01 · Engenharia · Prospecção: busca em segundo plano com limite de 50 s e 4 servidores (antes uma busca lenta derrubava a página no Safari); publicado.
- 2026-12-01 · Engenharia · Prospecção: corrigido 406 do overpass-api.de (POST + User-Agent + Referer, como pedem os operadores) e servidores consultados em paralelo; publicado.
