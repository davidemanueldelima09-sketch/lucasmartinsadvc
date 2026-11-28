---
name: nexora-asaas
description: Integração de pagamentos Asaas do NEXORA — assinaturas, checkout hospedado, PIX/boleto/cartão, webhooks idempotentes, reconciliação, upgrade/downgrade/cancelamento. Use ao mexer em src/lib/integrations/asaas, api/webhooks/asaas, billing ou tabelas subscriptions/payment_transactions/invoices/asaas_webhook_events.
---

# Asaas no NEXORA

Docs oficiais: https://docs.asaas.com/ (API v3). Detalhes do projeto: `nexora/INTEGRATIONS.md`.

## Arquivos
- `src/lib/integrations/asaas/client.ts` — `AsaasClient` (base URL por `ASAAS_ENV`: sandbox `https://api-sandbox.asaas.com/v3`, produção `https://api.asaas.com/v3`; header `access_token`; timeout; retry só em 5xx/rede; `AsaasError`).
- `types.ts`, `events.ts` (schemas Zod do webhook), `processor.ts` (**lógica pura**: `processAsaasEvent(evt, repo, now)`, `mapPaymentStatus`, `addCycle`), `repository.ts` (`supabaseBillingRepository()` com service role), `store.ts`, `webhook.ts`.
- `src/app/api/webhooks/asaas/route.ts`, `src/lib/actions/billing.ts`, `src/app/app/configuracoes/assinatura/`.
- Migration `..10_billing_extras.sql`: `redeem_coupon` (atômico), `expire_subscriptions()`.

## Invariantes
1. **Persistir antes de processar**: `asaas_webhook_events.event_id` único → duplicado responde 200 sem reprocessar.
2. Token `asaas-access-token` comparado com `timingSafeEqual`; inválido → 401; payload inválido → 400.
3. Falha ao persistir → 500 (Asaas reenvia). Falha ao processar → 200 + `status='failed'` (reprocessar em Superadmin › Webhooks).
4. Assinatura só vira `active` com pagamento `CONFIRMED`/`RECEIVED`(`_IN_CASH`). Renovação estende o período uma única vez por pagamento.
5. Cartão sempre no `invoiceUrl` hospedado — **nenhum dado de cartão** no NEXORA.
6. Sem `ASAAS_API_KEY` (`isAsaasConfigured()` false): UI mostra "Integração Asaas pendente de configuração". **Nunca simular cobrança.**
7. `externalReference` = `organization_id`; toda mutação de billing gera `audit_logs` com `action='billing'`; tabelas de billing só aceitam escrita via service role.

## Adicionar tratamento de evento
1. Mapear status/evento em `processor.ts` (função pura).
2. Usar apenas métodos do `BillingRepository` (estender a interface + implementação Supabase se precisar).
3. Teste em `tests/unit/asaas-processor.test.ts` com repositório em memória:
```ts
const res = await processAsaasEvent(evt("PAYMENT_RECEIVED", { status: "RECEIVED" }), repo, now);
expect(repo.subscription.status).toBe("active");
```

## Testar localmente
```bash
curl -X POST http://localhost:3000/api/webhooks/asaas \
  -H "asaas-access-token: $ASAAS_WEBHOOK_TOKEN" -H "content-type: application/json" \
  -d '{"id":"evt_test_1","event":"PAYMENT_RECEIVED","payment":{...}}'
```
Repita o mesmo `id` para validar idempotência; troque o token para validar 401.

## Validação
- [ ] `npx vitest run tests/unit/asaas-*`
- [ ] Sandbox antes de produção; nunca migrar para produção sem aprovação humana e checklist de homologação
