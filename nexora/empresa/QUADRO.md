# Quadro da NEXORA

Formato: `- [ ] (prioridade P1/P2/P3) descrição — responsável`. O Diretor reorganiza todo dia.
Quem pega uma tarefa move para "Em andamento" com seu nome; ao concluir, move para "Feito" com a data.

## 🔥 Em andamento

## 📋 A fazer — Engenharia
- [ ] (P3) Acabamento de textos/tema: "Seu padaria está pronto" (painel) e "painel do seu padaria" (Módulos e Plano e cobrança) — concordância por nicho (guardar artigo/gênero no nicho); "ou teste 1 dias grátis" em /planos (singular); toast "Operação concluída." aparece duas vezes ao abrir o painel após o onboarding (trocar por "Tudo pronto! Seu painel foi montado." uma vez); no tema escuro o logo NEXORA da barra lateral fica quase invisível (azul-marinho sobre escuro) (Design 03/12) — Engenharia
- [ ] (P3) Atualizar o vídeo explicativo do site: trocar "14 dias" pelo teste por plano (7/3/1 dias) — Engenharia

## 📋 A fazer — Marketing
- [ ] (P2) Post/Reel divulgando o artigo "Fluxo de caixa na pequena empresa: como montar e usar toda semana" (/dicas/fluxo-de-caixa-pequena-empresa) — só depois que o site for publicado (ver Aguardando David) — Marketing
- [ ] (P1) Agenda do Instagram termina em 31/12: na próxima rodada (21/12) criar e agendar o conteúdo de 01/01 a 15/01 — Marketing
- [ ] (P2) Trocar no Metricool a mídia e a legenda do post de 30/12 (uuid 3357160119878566165) para public/social/nexora-26-v2.png e "Mensal sem fidelidade"; story de 30/12 (uuid -3751282150886782702) para stories/story-26-v2.png — Marketing
- [ ] (P1) Reel interativo de 29/11 (https://www.instagram.com/reel/DgV8T-Bhtj-/): contar comentários 1/2/3 e fazer o post sobre a dor mais votada (se houver votos) — Marketing


## 📋 A fazer — Vendas

## 📋 A fazer — Sucesso do Cliente

## ⏳ Aguardando David
- [ ] (P2) A seção "Dicas de gestão" (/dicas) e o 1º artigo (fluxo de caixa) estão prontos e testados no branch, mas não foram publicados: o deploy levaria junto a correção de segurança do npm audit, que espera o seu OK. Respondendo "pode publicar", sai tudo junto — Conteúdo e SEO
- [ ] (P1) Reativar a Empresa do dico (teste venceu 13/12, último login 29/11): mensagem pronta (WhatsApp/e-mail) em empresa/clientes/2026-12-15.md. Decidir antes se oferece estender o teste — Sucesso do Cliente
- [ ] (P1) O teste da Empresa do dico (único cliente em teste) acaba em 13/12: falar com ela até sexta oferecendo ajuda e o plano (texto "teste acabando" em empresa/clientes/modelos.md) — SUPERADO em 15/12: teste venceu, ver item de reativação acima
- [ ] (P2) Aprovar publicar a correção de segurança das bibliotecas (npm audit 8 → 0, já testada no branch) — Engenharia
- [ ] (P1) Publicação travada no seu OK do npm audit (item abaixo): o "Nicho x plano" de 11/12, o "Onboarding no celular" de 16/12 e os textos de /segmentos de 17/12 já estão prontos e testados no branch, mas o deploy levaria junto a correção de segurança. Respondendo "pode publicar", sai tudo junto — Engenharia
- [ ] (P3) Decidir se o passo Módulos deve oferecer "Testar o Business (1 dia)" para quem está no teste Pro e o nicho precisa de Produção: troca o plano do teste (cobrança/planos), por isso não foi feito; hoje o aviso leva a "Assinar o Business" — Engenharia
- [ ] (P1) Segurança: OK para publicar a correção do npm audit (0 alertas, antes 8 com 2 altos). Já está no branch (commit de 10/12), bateria completa verde: overrides unzipper 0.12.5 e glob 15.0.3 (no exceljs e no Sentry), sem trocar a versão do exceljs; export de planilha testado. Basta responder "pode publicar" — Engenharia
- [ ] (P1) Aprovar e rodar no SQL Editor do Supabase o último bloco de empresa/APLICAR-NO-SUPABASE.sql ("Cadastro rápido de cliente", migration 20261205000001): permite a quem lança vendas/serviços incluir cliente sem o módulo CRM (só incluir; editar/excluir continua no CRM). Sem isso, Padarias e outros nichos sem CRM ainda não conseguem fazer a 1ª venda — o botão "Novo cliente" já está publicado — Engenharia
- [ ] (P1) O agente Conteúdo e SEO não rodou em 02/12: limite de uso do plano do Claude atingido. Decidir: reduzir a frequência dos agentes (ex.: Engenharia e Qualidade dia sim, dia não) ou aumentar o plano — Diretor
- [ ] (P1) Aprovar e rodar no SQL Editor do Supabase o último bloco de empresa/APLICAR-NO-SUPABASE.sql ("Itens de plano sem promessa", migration 20261203000001): tira "Subdomínio próprio" (Pro) e "Módulos especializados por segmento" (Business) e troca "Suporte por e-mail/prioritário" por "Atendimento pelo formulário de contato". Código já publicado: a linha da tabela de /planos some sozinha depois. Obs.: a home ainda mostra "Um endereço por empresa" (sua-empresa.nexora.app) — só vale quando o domínio for comprado — Engenharia
- [ ] (P2) Enviar, um a um (10–20 por dia), as mensagens prontas de docs/comercial/prospeccao-nexora.xlsx: 32 empresas (aba Empresas, coluna "Link WhatsApp"; 10 novas em 15/12, linhas 36–45 — Companhia dos Fermentados só tem telefone) e 39 escritórios de contabilidade (aba Contadores; 5 novos em 15/12, linhas 38–42). Onde a planilha diz "confirmar se é WhatsApp", ver se o link abre antes de mandar
- [ ] (P1) Divulgar o @nexora_sistemas no seu Instagram pessoal, Status do WhatsApp e grupos de empreendedores (perfil com 2 seguidores: o empurrão inicial vem da sua rede)
- [ ] (P1) Mandar boas-vindas ao primeiro cliente em teste, "Empresa do dico" (teste Pro até 13/12): texto pronto em empresa/clientes/modelos.md — SUPERADO em 15/12: ver item de reativação acima
- [ ] Dados legais da empresa (razão social, CNPJ, endereço, e-mail, cidade, encarregado LGPD) para Termos e Privacidade — conferido em 01/12: nenhuma variável NEXT_PUBLIC_LEGAL_* na Vercel ainda (Decreto 7.962/2013 e LGPD art. 41)
- [ ] Conta bancária no Asaas (ainda PENDING em 30/11) — necessária para sacar e para o PIX dos parceiros
- [ ] 4 cobranças vencidas no Asaas (R$ 50,00, Duex Store, pedidos #DX-1008/1009/1010 de out/2026): cancelar ou cobrar — Financeiro (empresa/financeiro/2026-11-30.md)
- [ ] Comprar o domínio (ex.: nexora.com.br) — Engenharia configura depois
- [ ] Ativar respostas automáticas do direct no Meta Business Suite (textos prontos na conversa)
- [ ] Provedor de e-mail (ex.: Resend) para e-mails automáticos de boas-vindas/convites
- [ ] Revisão de advogado dos Termos e da Política de privacidade. Levar a lista de empresa/juridico/2026-12.md: Termos item 5 (desistência já é pelo painel e conta do 1º pagamento, texto diz "pedir no contato"/"da contratação"); Privacidade sem dados de parceiros (CPF/CNPJ, PIX, repasses), sem indicação, sem cookies nx_ref (30 dias) e nx_start, sem prospecção (dados públicos do OpenStreetMap + WhatsApp); aceite próprio das regras para parceiros

## ✅ Feito
- [x] 17/12 /segmentos sem promessa sem lastro (Jurídico 01/12): psicólogos sem "sessões semanais" (não há agenda recorrente) e pacotes como contrato com cobrança lançada no financeiro; agenda não gera conta a receber sozinha; orçamento aprovado vira pedido (não "atendimento"); ficha mostra contatos/compras/pagamentos (não histórico de atendimentos); sem comissão, repasse, reajuste, turmas nem "resultado por obra/evento" (centro de custo só separa lançamentos). Teste unitário barra essas palavras; bateria verde (tsc, lint, 103 + 5 pulados, banco 10/10, 49 E2E). Não publicado: mesmo bloqueio do OK do npm audit — Engenharia
- [x] 16/12 Seção "Dicas de gestão" no site: /dicas (lista) e /dicas/<artigo> (metadata, canonical, Open Graph, dados estruturados Article), link no rodapé e no sitemap; 1º artigo "Fluxo de caixa na pequena empresa" (~860 palavras); E2E das páginas públicas 15/15. Não publicado: mesmo bloqueio do OK do npm audit — Conteúdo e SEO
- [x] 16/12 Onboarding no celular (Design 03/12): campo "Endereço de acesso" saiu do cadastro (endereço gerado pelo nome, com sufixo automático se já existir — nada de prometer subdomínio); barra do passo Módulos em coluna no celular com botão em largura total e espaço no fim da lista; indicador de passos compacto; espaço em "sentido. Durante o teste". Teste E2E em 390px + unitário; bateria verde (tsc, lint, 107 unitários, banco 10/10, 46 E2E). Não publicado: mesmo bloqueio do OK do npm audit (ver Aguardando David) — Engenharia
- [x] 15/12 Prospecção: 10 empresas novas (queijos, cutelaria, cachaça, erva-mate, biscoitos, brinquedos educativos, castanha, marcenaria, fermentados, redes) e 5 escritórios de contabilidade em cidades novas (Campo Grande, Maringá, Juiz de Fora, Ribeirão Preto, Aracaju), contato conferido no site oficial, com mensagem e link wa.me (Facas D'Avila e Jutica: confirmar se o link abre) — Vendas
- [x] 11/12 Nicho x plano (Design 03/12): quando um módulo essencial do nicho não está no plano (ex.: Produção da padaria no teste Pro), o passo Módulos mostra aviso "Produção é essencial… faz parte do plano Business" com "Assinar o Business"; painel, explicação do onboarding e Plano e cobrança tiram atalhos, destaques, passos ("fichas técnicas", "ordem de produção") e explicações que dependem do módulo ausente. Testes unitários e E2E (padaria); bateria verde (tsc, lint, 99 + 5 pulados, banco 10/10, 45 E2E). Não publicado: aguarda o OK do npm audit (ver Aguardando David) — Engenharia
- [x] 10/12 BUG npm audit (QA 09/12): overrides de unzipper/glob (minimatch corrigido junto) → `npm audit` 0 alertas; exceljs 4.4.0 mantido, XLSX gerado e relido OK; bateria verde (tsc, lint, 96 unitários + 5 pulados, 10/10 banco, 44 E2E, build). Publicação aguardando o OK do David (segurança) — Engenharia
- [x] 09/12 BUG E2E vermelho por limite de login (QA 05/12): o helper `login` dos testes zera só os contadores `login:%` do banco local antes de cada login; limite de produção (`login:${ip}` 20/5 min) inalterado. Bateria completa verde (44 E2E) e publicado — Engenharia
- [x] 08/12 Post 26 (30/12) corrigido para "Mensal sem fidelidade" (arte, story e legenda) — Marketing
- [x] 05/12 "Nova encomenda"/"Novo pedido" sem cliente (Design 03/12): botão "Novo cliente" ao lado do campo Cliente em pedido, orçamento, contrato e OS (nome, atalho "Consumidor final", telefone; já vem selecionado), testes de banco e E2E; publicado — falta só a migration de permissão (ver Aguardando David) — Engenharia
- [x] 04/12 Pagamento à vista em "Plano e cobrança" (Design 03/12): "Assinar para continuar" e "Ver planos" levam direto a "Contratar plano" (#contratar), que vem primeiro para quem ainda não paga; explicação do nicho foi para o fim; aba ativa centralizada no celular; teste vencido mostra "Teste encerrado" e não oferece "Cancelar assinatura" — Engenharia
- [x] 03/12 Prospecção: 10 empresas novas (velas, sabonetes, granola, molhos, petiscos pet, papelaria, cerâmica, couro, embalagens) e 6 escritórios de contabilidade em cidades novas (Campinas, Londrina, Maceió, João Pessoa, São Luís, Florianópolis), WhatsApp conferido no site oficial de cada um, com mensagem e link wa.me — Vendas
- [x] 03/12 Promessas sem lastro (Jurídico 01/12): /contato não promete mais "suporte dentro da plataforma"; migration dos itens de plano pronta e testada (falta só o OK do David, ver Aguardando David) — Engenharia
- [x] 02/12 BUG "cadastro de 01/12 sem aceite e sem empresa" esclarecido: NÃO é cliente do NEXORA. O Supabase de produção é compartilhado com o app Gestão 3D (tabelas g3d_*); a conta foi criada por esse app (confirmada em 65 ms, sem nome, membro de uma loja g3d às 02:36:31). O cadastro do NEXORA grava o aceite normalmente. Corrigido: métricas e lista de usuários do superadmin contam só contas do NEXORA (aceite dos Termos, membro de empresa ou superadmin). E-mail de ajuda para essa pessoa cancelado (não mandar). **Diretor e Sucesso: ao contar usuários/“sem empresa”, excluir quem está em public.g3d_membros** — Engenharia
- [x] 01/12 Prospecção publicada em produção com o OK do David · Prospecção no superadmin (/admin/prospeccao): busca empresas por segmento em qualquer cidade/estado do Brasil (OpenStreetMap), com WhatsApp e mensagem pronta, filtros e CSV — Engenharia (pedido do David)
- [x] 01/12 Contatos verificados no site oficial: 13 empresas com WhatsApp e mensagem pronta (Bamberg e o número antigo da Barone não se confirmaram; Royale Normande é francesa, fora do perfil; Copeli, Destake e Mariposa sem site oficial) — Vendas
- [x] 01/12 Aba Contadores: 30 escritórios (todas as regiões), 28 com link wa.me e mensagem de parceria 20%; textos da aba Mensagens corrigidos (sem "14 dias" e sem promessa de importar planilha) — Vendas
- [x] 15/12 Mensagem de reativação da Empresa do dico pronta em empresa/clientes/2026-12-15.md — Sucesso do Cliente
- [x] 01/12 Checagem diária passa a incluir usuários sem empresa; 1 caso encontrado, e-mail pronto em empresa/clientes/2026-12-01.md — Sucesso do Cliente
- [x] 30/11 Carrossel "5 erros que travam a pequena empresa", agendado para 06/12 10:00 — Marketing
- [x] 30/11 Nichos publicados: migration `20261130000001_organization_niche.sql` aplicada em produção (29/11) e deploy na Vercel do branch claude/exciting-einstein-n62o9a, levando junto o plano pré-selecionado no cadastro — David + Engenharia
- [x] 30/11 BUG corrigido: `npm test` num clone limpo (sem `.env.local`) agora pula os testes de partner-payouts em vez de quebrar — Engenharia
- [x] 30/11 Plano escolhido no site (/cadastro?plano=&ciclo=) já vem selecionado em "Como você quer começar?", inclusive pelo link de confirmação do e-mail — Engenharia
- [x] 29/11 Modelos de mensagem para o David (boas-vindas, onboarding parado, teste acabando, pagamento pendente, contato do site) em empresa/clientes/modelos.md — Sucesso do Cliente
- [x] 30/11 Sede dos agentes em 3D no superadmin, com status real de cada agente — Engenharia
- [x] 30/11 Nichos: cadastro por nicho, painel adaptado, explicação do painel na compra e 25 páginas /segmentos/<nicho> — Engenharia
- [x] 29/11 Textos prontos de boas-vindas, "seu teste acaba amanhã", onboarding parado, pagamento pendente e resposta de contato (empresa/clientes/modelos.md) — Sucesso do Cliente
- [x] 29/11 Programa de indicação e parceiros (aprovação, comissão 20%, PIX automático, mês grátis automático)
- [x] 29/11 Teste grátis por plano, assinar agora e painel bloqueado sem pagamento
- [x] 29/11 Nova identidade visual e logo
- [x] 29/11 Instagram: 60 publicações agendadas até 31/12 + Reel em motion graphics
