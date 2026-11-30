# Gestão 3D — vendas, custos e lucro da loja de impressão 3D

Sistema web (funciona no computador e no celular) para organizar a loja:

| Tela | O que faz |
|---|---|
| **Painel** | Faturamento, custo das peças, despesas e **lucro líquido** do mês; gráfico dos últimos 6 meses; mais vendidos; resultado por canal; pedidos a receber, fila de produção e estoque baixo. |
| **Vendas** | Pedidos e orçamentos com cliente, canal, itens, frete, desconto e taxa do canal. Status (orçamento → produção → pronto → entregue) e pago/pendente. Lucro de cada pedido. |
| **Produtos** | Catálogo com **calculadora de custo** (filamento + energia + desgaste da máquina + falhas + mão de obra + extras) e **preço sugerido** para cada canal (Shopee, Mercado Livre…). |
| **Filamentos** | Estoque por material/cor. Desce sozinho a cada venda, sobe ao registrar compra. Aviso de estoque baixo. |
| **Despesas** | Luz, peças, embalagem, anúncios, aluguel… com total por categoria. |
| **Ajustes** | Preço do kWh, consumo da impressora, custo/hora da máquina, sua hora de trabalho, taxa de falha, margem, taxas dos canais, **backup**, exportação para Excel (CSV) e dados de exemplo. |

## Como o lucro é calculado
- **Custo da peça** = filamento (g × R$/kg) + energia (h × W × R$/kWh) + desgaste da máquina (h × R$/h) + falhas (% sobre os três anteriores) + acabamento (min × sua hora) + extras.
- **Lucro da venda** = total cobrado − custo das peças − taxa do canal − custo do envio.
- **Lucro líquido do mês** = lucro das vendas − despesas operacionais.
- Compra de filamento é **estoque**: não reduz o lucro do mês (o filamento já entra no custo de cada peça vendida), mas aparece no *saldo de caixa*.
- Orçamentos e vendas canceladas não entram nas contas nem baixam estoque.
- O custo e a taxa ficam "congelados" na venda: mudar preços depois não altera o histórico.

## Onde ficam os dados
No navegador do aparelho (localStorage). **Faça backup em Ajustes → Baixar backup** com frequência e guarde no Drive. Para usar em outro aparelho, restaure o backup lá.

## Rodar / publicar
```bash
cd gestao-3d
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/ (site estático)
```
Publicar no Cloudflare: Workers & Pages → Create → Import repository, *Root directory* `gestao-3d`, build `npm run build`, deploy `npx wrangler deploy`. Também funciona na Vercel/Netlify (pasta `dist/`).
