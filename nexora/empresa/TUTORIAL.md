# Tutorial — colocar tudo no ar (NEXORA + agentes)

Tudo já está pronto e testado (verificação de tipos, lint, 75 testes de unidade, 7 de banco, 38 de navegação, build).
Faltam 3 coisas que só você pode liberar. Faça na ordem.

## 1. Dar acesso ao GitHub para as rotinas (5 min) — o mais importante
Sem isso nenhum agente consegue salvar trabalho.
1. Abra **https://claude.ai/code** e entre em **Rotinas** (Routines).
2. Para cada uma das 10 rotinas (Diretor, Marketing, Engenharia, Qualidade, Sucesso do Cliente, Vendas, Financeiro, Conteúdo e SEO, Design, Jurídico):
   editar → **Repositórios** → adicionar `davidemanueldelima09-sketch/lucasmartinsadvc` com **escrita** → salvar.
3. Quer que trabalhem mais? Na mesma tela, diminua o intervalo. Sugestão: Engenharia e Diretor várias vezes ao dia; os outros como estão.
   Lembre: cada execução gasta do seu limite de uso, e agente sem tarefa no quadro só registra que descansou.
- Ajuda oficial: https://code.claude.com/docs/en/claude-code-on-the-web
- Repositório: https://github.com/davidemanueldelima09-sketch/lucasmartinsadvc

Depois disso, abra esta sessão de novo e diga **"envia"**: eu mando para o GitHub todos os commits que estão presos aqui.

## 2. Atualizar o banco de produção (2 min)
São duas mudanças que **só acrescentam** (não apagam nada): a coluna do nicho das empresas e as tabelas da sede dos agentes.
1. Abra o editor SQL do Supabase: **https://supabase.com/dashboard/project/fivkekfnztaaexhvorgj/sql/new**
2. Cole todo o conteúdo do arquivo `nexora/empresa/APLICAR-NO-SUPABASE.sql` e clique em **Run**.
   (Ou me diga "pode aplicar no banco" e aprove o pedido de permissão que aparecer.)

## 3. Publicar o site (1 min)
Diga **"pode publicar"** e aprove o pedido de permissão: eu publico na Vercel.
- Projeto na Vercel: https://vercel.com/davidwebstudio/nexora-app
- Site: https://nexora-app-black.vercel.app

## Onde ver cada coisa depois de publicado
| O quê | Link |
|---|---|
| Sede dos agentes em 3D (superadmin) | https://nexora-app-black.vercel.app/admin/agentes |
| Páginas por nicho | https://nexora-app-black.vercel.app/segmentos (ex.: `/segmentos/dentistas`, `/segmentos/pediatras`, `/segmentos/restaurantes`, `/segmentos/mercados`) |
| Cadastro com escolha do nicho | https://nexora-app-black.vercel.app/cadastro |
| Quadro de tarefas dos agentes | https://github.com/davidemanueldelima09-sketch/lucasmartinsadvc/blob/claude/exciting-einstein-n62o9a/nexora/empresa/QUADRO.md |
| Diário dos agentes | https://github.com/davidemanueldelima09-sketch/lucasmartinsadvc/blob/claude/exciting-einstein-n62o9a/nexora/empresa/DIARIO.md |
| Apresentação da Nexora | https://claude.ai/artifact/KyhYia3JJkSNYejJ9aysM4 |
| Sede 3D avulsa (versão anterior, fora do SaaS) | https://claude.ai/artifact/Uiu5a3KhCi34z16m8ZSFek |

**Atenção:** o superadmin exige verificação em duas etapas. Se ainda não ativou, entre em
https://nexora-app-black.vercel.app/app/configuracoes/perfil → "Ativar com app autenticador".

## Como os agentes aparecem trabalhando na sede
A regra 7 de `nexora/empresa/AGENTES.md` manda cada agente, ao começar e ao terminar, gravar o próprio status
(`trabalhando` + a tarefa, depois `descansando` + o que fez) na tabela `agent_status` do banco.
Como todos os agentes leem o AGENTES.md no início, **não precisa mudar o texto das rotinas**: basta o passo 1.
A página do superadmin lê essa tabela e se atualiza sozinha a cada 30 segundos.
