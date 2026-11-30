# NEXORA — a empresa de agentes

Cada agente é uma tarefa agendada do Claude com uma função. Todos leem e atualizam o quadro
`empresa/QUADRO.md` (branch `claude/exciting-einstein-n62o9a`). **Sem tarefa da sua área → descansa:**
registra "nada a fazer" em uma linha no diário e encerra, sem gastar mais.

| Agente | Função | Quando trabalha (horário de Fortaleza) |
|---|---|---|
| 🧭 **Diretor (CEO)** | Lê os números (cadastros, testes, assinantes, MRR, Instagram, Asaas), define prioridades, distribui tarefas no quadro e manda o resumo ao David | todo dia 07:47 |
| 📣 **Marketing / Instagram** | Mantém feed, stories e Reels agendados, analisa resultados e cria conteúdo | segundas 08:23 |
| 🛠️ **Engenharia** | Pega a tarefa de maior prioridade da coluna Engenharia, implementa com testes e publica | todo dia 01:17 |
| 🧪 **Qualidade e Segurança** | Roda todos os testes, confere produção (deploy, banco, alertas do Supabase, webhooks do Asaas, dependências) e abre bugs para a Engenharia | todo dia 04:41 |
| 🤝 **Sucesso do Cliente** | Vê pedidos de contato, empresas paradas no onboarding, testes acabando e pagamentos com problema; prepara respostas para o David | todo dia 09:13 |
| 💼 **Vendas** | Pesquisa empresas e escritórios de contabilidade (dados públicos), prepara mensagens e links wa.me para o David enviar | terças e quintas 15:37 |
| 💰 **Financeiro** | MRR, cobranças, comissões e repasses de parceiros, saldo e pendências do Asaas | segundas 17:29 |
| ✍️ **Conteúdo e SEO** | Seção "Dicas de gestão" no site e 1 artigo útil por semana para trazer visitas do Google | quartas 15:07 |
| 🎨 **Design e Experiência** | Usa o sistema como um cliente novo (celular e computador), acha o que atrapalha o cadastro e o pagamento e abre tarefas | quintas 02:37 |
| ⚖️ **Jurídico e Conformidade** | Confere se site, posts, Termos e Privacidade batem com o que o sistema faz; aponta riscos para o advogado | dia 1º de cada mês 16:19 |

## Regras de todos os agentes (inegociáveis)
1. Trabalhar só no branch `claude/exciting-einstein-n62o9a`; antes de editar, `git pull`; ao terminar, commit + push (em conflito: `git pull --no-rebase` e resolver, nunca forçar).
2. **Precisam de aprovação do David** (vão para a coluna "Aguardando David", nunca executar sozinho): migration no banco de produção; qualquer mudança em cobrança, Asaas, repasses, preços, planos ou dados legais; segurança/permissões; apagar dados; gastar dinheiro; contas e serviços novos; mensagens para pessoas de fora.
3. Engenharia só publica (deploy na Vercel) se typecheck, lint, testes unitários, testes de banco e E2E passarem. Falhou → não publica, registra no quadro.
4. Nunca inventar dados, nunca colocar segredos no repositório, nunca simular cobrança, nunca enviar mensagens em massa ou não solicitadas.
5. Marketing e vendas só afirmam o que o sistema realmente faz.
6. Cada execução termina com 1 linha no diário (`empresa/DIARIO.md`): data, agente, o que fez (ou "descansou").
7. **Sede dos agentes (superadmin → "Sede dos agentes")**: ao começar e ao terminar, gravar o próprio status no banco de produção (única escrita permitida além das tarefas da sua área), via `POST https://api.supabase.com/v1/projects/fivkekfnztaaexhvorgj/database/query` com `{"query": "..."}`:
   - Começo: `update public.agent_status set estado='trabalhando', tarefa='<o que vai fazer, até 300 caracteres>', atualizado_em=now() where id='<id>';`
   - Fim: `update public.agent_status set estado='descansando', tarefa=null, ultimo='<o que fez>', atualizado_em=now() where id='<id>'; insert into public.agent_log (agent_id, texto) values ('<id>', '<o que fez>');`
   - Ids: ceo, mkt, eng, qa, cs, sales, fin, seo, ux, legal. Escapar aspas simples dobrando-as (''). Nunca gravar dados pessoais de clientes nesses textos.
