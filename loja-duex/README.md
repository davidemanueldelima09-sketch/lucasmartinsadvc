# Duex 3D Store: site da loja

Site em preto e dourado, feito a partir da logo. Vite + React + TypeScript.

| Página | O que faz |
| --- | --- |
| `/` | Abertura (o bico "imprime" a logo), destaques, prévia de nome em 3D, dúvidas |
| `/catalogo` | Busca, categorias, descontos e ordenação |
| `/produto/:id` | Fotos, cores, texto na peça, quantidade |
| `/personalizar` | Pedido sob medida com prévia em 3D, enviado pelo WhatsApp |
| `/pedidos-personalizados` | Formulário com nome, CPF, endereço e fotos; cai na aba Personalizados do admin |
| `/pedido` | Peças escolhidas, dados do cliente e envio |
| `/admin` | Pedidos, catálogo (nome, preço, fotos, desconto, cores), textos do site, avisos e senha |

## Rodar
```bash
npm install
npm run dev
npm run build   # gera dist/
```

## Dados
Catálogo, pedidos e admin usam as funções `g3d_vitrine`, `g3d-pedido-site` e `g3d-admin-site` no Supabase
(`src/api.ts` e `src/admin/api.ts`). O preço é recalculado no servidor.
A integração com o sistema da loja ainda não existe: o ponto de ligação é `enviarPedido`, em `src/api.ts`.
Os pedidos de `/personalizar` vão só para o WhatsApp. As fotos do cliente ficam no bucket privado
`duex-pedidos-fotos` (função `duex-foto`, em `supabase/functions/`) e abrem pelo link `/foto/:id` da mensagem.
Cada foto é apagada depois de 45 dias.

Variáveis opcionais: `VITE_LOJA_SLUG`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`.

As imagens da logo ficam em `src/assets/logo-*.webp` e `public/img/`.

Os pedidos personalizados ficam na tabela `duex_personalizados` (contém CPF: sem acesso público), pela função `duex-personalizados`.
