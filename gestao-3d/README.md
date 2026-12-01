# Gestão 3D — vendas, custos e lucro da loja de impressão 3D

**No ar:** https://gestao-3d-iota.vercel.app

Sistema web (funciona no computador e no celular) para organizar a loja, com login, dados na nuvem e sincronização em tempo real entre aparelhos e pessoas da equipe.

| Tela | O que faz |
|---|---|
| **Painel** | Faturamento, custo das peças, despesas e **lucro líquido** do mês; gráfico dos últimos 6 meses; mais vendidos; resultado por canal; pedidos a receber, fila de produção e estoque baixo. |
| **Vendas** | Pedidos e orçamentos com cliente (autocompleta quem já comprou), canal, itens, frete, desconto, taxa do canal e **prazo de entrega** (atrasados em vermelho). Status (orçamento → produção → pronto → entregue) e pago/pendente. Lucro de cada pedido. |
| **Clientes** | Montado a partir das vendas: pedidos, total gasto, lucro gerado, a receber, última compra, link direto para WhatsApp/Instagram e aviso de clientes recorrentes que sumiram. |
| **Produtos** | Catálogo com **calculadora de custo** (filamento + energia + desgaste da máquina + falhas + mão de obra + extras), **peças multicor** (vários filamentos por peça), impressora usada e **preço sugerido** para cada canal (Shopee, Mercado Livre…). |
| **Filamentos** | Estoque por material/cor. Desce sozinho a cada venda, sobe ao registrar compra. Aviso de estoque baixo. |
| **Despesas** | Luz, peças, embalagem, anúncios, aluguel… com total por categoria. |
| **Ajustes** | Conta e **equipe**, **impressoras** (consumo e desgaste de cada uma), **metas mensais**, preço do kWh, sua hora de trabalho, taxa de falha, margem, taxas dos canais, backup, exportação para Excel (CSV) e dados de exemplo. |

O Painel também mostra o progresso das metas (e se o mês está no ritmo), as horas de uso de cada impressora e os pedidos atrasados.

## Como o lucro é calculado
- **Custo da peça** = filamento (g × R$/kg) + energia (h × W × R$/kWh) + desgaste da máquina (h × R$/h) + falhas (% sobre os três anteriores) + acabamento (min × sua hora) + extras.
- **Lucro da venda** = total cobrado − custo das peças − taxa do canal − custo do envio.
- **Lucro líquido do mês** = lucro das vendas − despesas operacionais.
- Compra de filamento é **estoque**: não reduz o lucro do mês (o filamento já entra no custo de cada peça vendida), mas aparece no *saldo de caixa*.
- Orçamentos e vendas canceladas não entram nas contas nem baixam estoque.
- O custo e a taxa ficam "congelados" na venda: mudar preços depois não altera o histórico.

## Onde ficam os dados
- **Com conta (recomendado):** no Supabase, tabelas `g3d_lojas`, `g3d_membros` e `g3d_registros` (cada registro é um JSON). As regras de segurança (RLS) garantem que cada pessoa só vê as lojas de que faz parte. O app salva primeiro no aparelho e envia em seguida, então **funciona sem internet** e sincroniza quando a conexão volta. Mudanças feitas em outro aparelho aparecem na hora (Supabase Realtime). O status aparece no canto do menu ("Salvo na nuvem", "Salvando…", "Sem internet").
- **Sem conta:** só no navegador do aparelho. Dá para migrar depois: ao criar a loja na nuvem, os dados do aparelho vão junto.

### Equipe
O dono adiciona pessoas em **Ajustes → Conta e equipe** com e-mail e senha inicial. A função `g3d-membro` (Supabase Edge Function) cria a conta já confirmada e dá acesso à loja. Assim ninguém depende de receber e-mail de confirmação.

### Banco de dados
- `supabase/schema.sql` — tabelas, regras de segurança, gatilhos e tempo real (pode rodar de novo sem problema).
- `supabase/functions/g3d-membro/` — função de equipe.

## Rodar / publicar
```bash
cd gestao-3d
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/ (site estático)
```
Publicado na Vercel (projeto `gestao-3d`): `npm run build` e depois `npx vercel deploy --prod` com o conteúdo de `dist/`. Para usar domínio próprio, adicione em Vercel → Settings → Domains e inclua o novo endereço em Supabase → Authentication → URL Configuration → Redirect URLs.

O `wrangler.jsonc` permite publicar também no Cloudflare Workers, se preferir.
