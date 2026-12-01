# Duex 3D Store — site de vendas

**No ar:** https://duex3d.vercel.app · **Administração:** https://duex3d.vercel.app/admin (abre o sistema Gestão 3D → Loja virtual)

Landing page + catálogo + página de produto + carrinho, ligados ao sistema **Gestão 3D**:

- Os produtos vêm do sistema (só os marcados como "Publicado" em Loja virtual), com fotos, descrição, cores, preço e promoção.
- O pedido é conferido no servidor (função `g3d-pedido-site`, em `gestao-3d/supabase/functions/`): preços recalculados, produtos ocultos recusados, limite de pedidos seguidos.
- O pedido entra em **Vendas** como "Orçamento" (selo 🛒 Site), dispara **notificação push** nos aparelhos ativados e **e-mail** (se `RESEND_API_KEY` estiver configurada no Supabase), e o cliente envia o resumo pelo **WhatsApp** da loja.
- A vitrine pública (`g3d_vitrine`) só expõe nome, preço, categoria e campos do site; custos nunca saem do sistema.

## Rodar / publicar
```bash
cd loja-duex
npm install
npm run dev
npm run build   # dist/ → publicado na Vercel (projeto duex3d)
```
Variáveis opcionais: `VITE_LOJA_SLUG` (padrão `duex3d`), `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`.

Logo: `public/img/` (fundo preto removido; ícones e imagem de compartilhamento gerados a partir dela).
