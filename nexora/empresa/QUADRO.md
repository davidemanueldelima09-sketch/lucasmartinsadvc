# Quadro da NEXORA

Formato: `- [ ] (prioridade P1/P2/P3) descrição — responsável`. O Diretor reorganiza todo dia.
Quem pega uma tarefa move para "Em andamento" com seu nome; ao concluir, move para "Feito" com a data.

## 🔥 Em andamento

## 📋 A fazer — Engenharia
- [ ] (P1) BUG: E2E vermelho num clone limpo — `tests/e2e/security.spec.ts:52` "superadmin inexistente para usuário comum (404)" estoura 60s em `newCompany` (espera /onboarding/plano) porque o login mostra "Muitas tentativas": a suíte inteira (44 testes, todos do mesmo IP) passa de 20 logins em 5 min e bate no limite `login:${ip}` de `src/lib/actions/auth.ts:30`. Falhou em 2 rodadas completas seguidas; sozinho passa. Começou com o teste novo de 05/12 (+1 login). Corrigir no teste (ex.: limite maior/chave por e-mail só em ambiente de teste, ou limpar `rate_limits` no global-setup/helpers) sem afrouxar o limite em produção. Enquanto não corrigir, a regra 3 impede publicar (QA 05/12) — Engenharia
- [ ] (P1) BUG: `npm audit --omit=dev` voltou com 7 alertas (1 baixo, 6 moderados; ontem 0): glob ≤14.0.5 (GHSA-c6wh-w8c3-cv3g) via exceljs → archiver/zip-stream/archiver-utils/rimraf (exceljs usado em `src/components/reports/export.ts`) e minimatch 11.0.6–11.0.9 (GHSA-3924-r96c-gp9w) via @sentry/bundler-plugins. O `npm audit fix --force` sugere exceljs@0.3.0 (rebaixamento, NÃO usar); tentar `npm audit fix` sem --force e/ou `overrides` de glob/minimatch para versões corrigidas, rodar a bateria e confirmar o export de relatórios. Risco baixo (sem entrada do usuário nesses caminhos), mas é segurança (QA 05/12) — Engenharia
- [ ] (P2) Nicho x plano em conflito: Padarias (e Indústrias, mesmo foco) têm "Produção" como essencial, 1º destaque, atalho "Nova produção" e o passo "Monte as fichas técnicas", mas o teste escolhido (Pro) não inclui Produção ("Disponível no plano Business"); o painel some com o atalho e mantém o passo impossível. Sugestão: no passo Módulos, quando um essencial do nicho exigir Business, mostrar aviso com "Testar o Business" (1 dia) ou "Assinar Business"; e nos "primeiros passos"/explicação usar só o que o plano atual libera (Design 03/12) — Engenharia
- [ ] (P2) Onboarding no celular (390px): na barra fixa do passo Módulos o botão "Concluir e abrir o painel" estoura a borda e a barra cobre o 1º módulo (Vendas); o indicador de passos encosta "Módulos" na borda; falta espaço em "selecionados.Durante o teste". No passo "Sua empresa", o campo obrigatório "Endereço de acesso" promete subdomínio ("Seu painel ficará disponível neste subdomínio") que ainda não existe (domínio não comprado). Sugestão: botão em largura total abaixo do contador no celular + padding-bottom na lista; esconder o endereço (gerar pelo nome) até o domínio existir (Design 03/12) — Engenharia
- [ ] (P3) Acabamento de textos/tema: "Seu padaria está pronto" (painel) e "painel do seu padaria" (Módulos e Plano e cobrança) — concordância por nicho (guardar artigo/gênero no nicho); "ou teste 1 dias grátis" em /planos (singular); toast "Operação concluída." aparece duas vezes ao abrir o painel após o onboarding (trocar por "Tudo pronto! Seu painel foi montado." uma vez); no tema escuro o logo NEXORA da barra lateral fica quase invisível (azul-marinho sobre escuro) (Design 03/12) — Engenharia
- [ ] (P2) Conferir /segmentos (ex.: psicólogos "sessões semanais", "pacotes e mensalidades") e ajustar o texto do que o sistema não faz (Jurídico 01/12) — Engenharia
- [ ] (P2) Seção "Dicas de gestão" no site (artigos curtos e úteis, com chamada para o teste grátis) — Conteúdo e SEO (quarta)
- [ ] (P3) Atualizar o vídeo explicativo do site: trocar "14 dias" pelo teste por plano (7/3/1 dias) — Engenharia

## 📋 A fazer — Marketing
- [ ] (P1) Reel interativo de 29/11 (https://www.instagram.com/reel/DgV8T-Bhtj-/): contar comentários 1/2/3 e fazer o post sobre a dor mais votada (se houver votos) — Marketing

- [ ] (P2) Post 26 (30/12) "Cancele quando quiser / sem fidelidade": vale para o mensal, não para o anual pago adiantado (Termos: sem devolução proporcional após 7 dias). Trocar para "Plano mensal sem fidelidade" (Jurídico 01/12) — Marketing

## 📋 A fazer — Vendas

## 📋 A fazer — Sucesso do Cliente

## ⏳ Aguardando David
- [ ] (P1) Segurança: 7 alertas novos do npm audit em dependências (exceljs/glob e minimatch do Sentry, moderados/baixo, risco baixo). Engenharia vai atualizar pelo quadro; só ciente/OK para publicar a atualização — Qualidade
- [ ] (P1) Aprovar e rodar no SQL Editor do Supabase o último bloco de empresa/APLICAR-NO-SUPABASE.sql ("Cadastro rápido de cliente", migration 20261205000001): permite a quem lança vendas/serviços incluir cliente sem o módulo CRM (só incluir; editar/excluir continua no CRM). Sem isso, Padarias e outros nichos sem CRM ainda não conseguem fazer a 1ª venda — o botão "Novo cliente" já está publicado — Engenharia
- [ ] (P1) O agente Conteúdo e SEO não rodou em 02/12: limite de uso do plano do Claude atingido. Decidir: reduzir a frequência dos agentes (ex.: Engenharia e Qualidade dia sim, dia não) ou aumentar o plano — Diretor
- [ ] (P1) Aprovar e rodar no SQL Editor do Supabase o último bloco de empresa/APLICAR-NO-SUPABASE.sql ("Itens de plano sem promessa", migration 20261203000001): tira "Subdomínio próprio" (Pro) e "Módulos especializados por segmento" (Business) e troca "Suporte por e-mail/prioritário" por "Atendimento pelo formulário de contato". Código já publicado: a linha da tabela de /planos some sozinha depois. Obs.: a home ainda mostra "Um endereço por empresa" (sua-empresa.nexora.app) — só vale quando o domínio for comprado — Engenharia
- [ ] (P2) Enviar, um a um (10–20 por dia), as mensagens prontas de docs/comercial/prospeccao-nexora.xlsx: 23 empresas (aba Empresas, coluna "Link WhatsApp"; 10 novas em 03/12, linhas 25–34) e 34 escritórios de contabilidade (aba Contadores; 6 novos em 03/12, linhas 31–36). Onde a planilha diz "confirmar se é WhatsApp", ver se o link abre antes de mandar
- [ ] (P1) Divulgar o @nexora_sistemas no seu Instagram pessoal, Status do WhatsApp e grupos de empreendedores (perfil com 2 seguidores: o empurrão inicial vem da sua rede)
- [ ] (P1) Mandar boas-vindas ao primeiro cliente em teste, "Empresa do dico" (teste Pro até 13/12): texto pronto em empresa/clientes/modelos.md
- [ ] Dados legais da empresa (razão social, CNPJ, endereço, e-mail, cidade, encarregado LGPD) para Termos e Privacidade — conferido em 01/12: nenhuma variável NEXT_PUBLIC_LEGAL_* na Vercel ainda (Decreto 7.962/2013 e LGPD art. 41)
- [ ] Conta bancária no Asaas (ainda PENDING em 30/11) — necessária para sacar e para o PIX dos parceiros
- [ ] 4 cobranças vencidas no Asaas (R$ 50,00, Duex Store, pedidos #DX-1008/1009/1010 de out/2026): cancelar ou cobrar — Financeiro (empresa/financeiro/2026-11-30.md)
- [ ] Comprar o domínio (ex.: nexora.com.br) — Engenharia configura depois
- [ ] Ativar respostas automáticas do direct no Meta Business Suite (textos prontos na conversa)
- [ ] Provedor de e-mail (ex.: Resend) para e-mails automáticos de boas-vindas/convites
- [ ] Revisão de advogado dos Termos e da Política de privacidade. Levar a lista de empresa/juridico/2026-12.md: Termos item 5 (desistência já é pelo painel e conta do 1º pagamento, texto diz "pedir no contato"/"da contratação"); Privacidade sem dados de parceiros (CPF/CNPJ, PIX, repasses), sem indicação, sem cookies nx_ref (30 dias) e nx_start, sem prospecção (dados públicos do OpenStreetMap + WhatsApp); aceite próprio das regras para parceiros

## ✅ Feito
- [x] 05/12 "Nova encomenda"/"Novo pedido" sem cliente (Design 03/12): botão "Novo cliente" ao lado do campo Cliente em pedido, orçamento, contrato e OS (nome, atalho "Consumidor final", telefone; já vem selecionado), testes de banco e E2E; publicado — falta só a migration de permissão (ver Aguardando David) — Engenharia
- [x] 04/12 Pagamento à vista em "Plano e cobrança" (Design 03/12): "Assinar para continuar" e "Ver planos" levam direto a "Contratar plano" (#contratar), que vem primeiro para quem ainda não paga; explicação do nicho foi para o fim; aba ativa centralizada no celular; teste vencido mostra "Teste encerrado" e não oferece "Cancelar assinatura" — Engenharia
- [x] 03/12 Prospecção: 10 empresas novas (velas, sabonetes, granola, molhos, petiscos pet, papelaria, cerâmica, couro, embalagens) e 6 escritórios de contabilidade em cidades novas (Campinas, Londrina, Maceió, João Pessoa, São Luís, Florianópolis), WhatsApp conferido no site oficial de cada um, com mensagem e link wa.me — Vendas
- [x] 03/12 Promessas sem lastro (Jurídico 01/12): /contato não promete mais "suporte dentro da plataforma"; migration dos itens de plano pronta e testada (falta só o OK do David, ver Aguardando David) — Engenharia
- [x] 02/12 BUG "cadastro de 01/12 sem aceite e sem empresa" esclarecido: NÃO é cliente do NEXORA. O Supabase de produção é compartilhado com o app Gestão 3D (tabelas g3d_*); a conta foi criada por esse app (confirmada em 65 ms, sem nome, membro de uma loja g3d às 02:36:31). O cadastro do NEXORA grava o aceite normalmente. Corrigido: métricas e lista de usuários do superadmin contam só contas do NEXORA (aceite dos Termos, membro de empresa ou superadmin). E-mail de ajuda para essa pessoa cancelado (não mandar). **Diretor e Sucesso: ao contar usuários/“sem empresa”, excluir quem está em public.g3d_membros** — Engenharia
- [x] 01/12 Prospecção publicada em produção com o OK do David · Prospecção no superadmin (/admin/prospeccao): busca empresas por segmento em qualquer cidade/estado do Brasil (OpenStreetMap), com WhatsApp e mensagem pronta, filtros e CSV — Engenharia (pedido do David)
- [x] 01/12 Contatos verificados no site oficial: 13 empresas com WhatsApp e mensagem pronta (Bamberg e o número antigo da Barone não se confirmaram; Royale Normande é francesa, fora do perfil; Copeli, Destake e Mariposa sem site oficial) — Vendas
- [x] 01/12 Aba Contadores: 30 escritórios (todas as regiões), 28 com link wa.me e mensagem de parceria 20%; textos da aba Mensagens corrigidos (sem "14 dias" e sem promessa de importar planilha) — Vendas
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
