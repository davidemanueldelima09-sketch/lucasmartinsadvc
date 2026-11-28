# ROADMAP — NEXORA

## Curto prazo (antes de produção)
- [ ] Suite Playwright (`tests/e2e/`) e `next build` verdes no pipeline `nexora-ci.yml`.
- [x] Rota protegida `/api/cron/expire-subscriptions` + Vercel Cron diário (`vercel.json`). Pendente: `CRON_SECRET` em produção.
- [ ] Homologação Asaas sandbox ponta a ponta (ver `INTEGRATIONS.md`).
- [ ] `ANTHROPIC_API_KEY` e avaliação real das respostas da IA (conjunto de perguntas de referência).
- [ ] Sentry (`@sentry/nextjs`) com scrubbing de PII.
- [ ] E-mail transacional: convites, boas-vindas, cobrança em atraso, contato.
- [ ] `/cadastro?plano=&ciclo=` pré-seleciona plano no checkout.
- [ ] Content-Security-Policy com nonce.
- [ ] Projeto Supabase de produção com PITR; domínio + wildcard DNS na Vercel.

## Médio prazo
- [ ] Telas dos módulos especializados (clínicas, salões, restaurantes, oficinas, construção, educação, eventos, transporte).
- [ ] LGPD: exportação e exclusão automatizadas do titular; job de expurgo por `data_retention_days`.
- [ ] Domínios customizados verificados (`organization_domains`).
- [ ] Integração WhatsApp/e-mail marketing para campanhas.
- [ ] Upload de anexos/logos (Supabase Storage com políticas por tenant).
- [ ] Emissão de NF-e/NFS-e (parceiro fiscal).
- [ ] Streaming de respostas da IA; relatórios inteligentes agendados.

## Longo prazo
- [ ] API pública com chaves por organização e webhooks de saída.
- [ ] App mobile (PWA) para vendedores e técnicos.
- [ ] Rate limit em Redis se o volume exigir.
