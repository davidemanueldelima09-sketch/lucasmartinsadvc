# INTEGRATIONS — NEXORA

| Integração | Estado | Credenciais |
|---|---|---|
| Supabase (Auth, Postgres, Storage) | Local funcionando; produção pendente | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Asaas (assinaturas, PIX, boleto, cartão hospedado) | Implementado e testado com mocks/curl; **não homologado** | `ASAAS_ENV`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` |
| Anthropic (NEXORA AI) | Implementado e testado com mocks; **sem chave** | `ANTHROPIC_API_KEY`, `NEXORA_AI_MODEL` (padrão `claude-sonnet-5-5`) |
| Sentry | **Não instalado** | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` |

## Asaas
Código: `src/lib/integrations/asaas/` (client com timeout/retry para 5xx e rede, `AsaasError`), processador puro (`processor.ts`) com repositório injetável, `src/app/api/webhooks/asaas/route.ts`, `src/lib/actions/billing.ts`, tela `Configurações › Plano e cobrança`.

**Fluxo:** cliente Asaas (CPF/CNPJ obrigatório) → assinatura (`MONTHLY`/`YEARLY`, `externalReference = organization_id`) → redireciona para `invoiceUrl` hospedado. Ativação **somente** via webhook de pagamento confirmado/recebido.

**Webhook** (`POST /api/webhooks/asaas`): header `asaas-access-token` = `ASAAS_WEBHOOK_TOKEN` (comparação timing-safe) → 401 se inválido; payload validado (400); limite de tamanho (413); persistido em `asaas_webhook_events` com `event_id` único (duplicado → 200 sem reprocessar); falha ao persistir → 500; falha ao processar → 200 e evento `failed` (reprocessar em Superadmin › Webhooks).

**Mapeamento:** status de pagamento `CONFIRMED`/`RECEIVED`/`RECEIVED_IN_CASH` → transação `received/confirmed`, fatura paga, assinatura `active`, período estendido pelo ciclo (sem estender duas vezes); `OVERDUE` → `past_due` + notificação; `REFUNDED`/`REFUND_*` → reembolso; `CHARGEBACK_*` → chargeback; `PAYMENT_CREDIT_CARD_CAPTURE_REFUSED`/`PAYMENT_REPROVED_BY_RISK_ANALYSIS` → `failed`; `PAYMENT_DELETED` → cancelada; `SUBSCRIPTION_DELETED`/`SUBSCRIPTION_INACTIVATED` → assinatura `canceled`; demais → `ignored`.

### Homologação sandbox → produção
1. Criar conta sandbox, gerar API key, definir `ASAAS_ENV=sandbox` e `ASAAS_API_KEY`.
2. Painel Asaas › Integrações › Webhooks: URL `https://<dominio>/api/webhooks/asaas`, token ≥32 caracteres = `ASAAS_WEBHOOK_TOKEN`, eventos de cobrança e assinatura, fila habilitada.
3. Testar: assinatura PIX paga; boleto vencido (OVERDUE); cartão recusado; reembolso; cancelamento; upgrade/downgrade; reenvio de evento (duplicado).
4. Conferir `asaas_webhook_events` sem `failed` e trilha em `audit_logs`.
5. Confirmar o Vercel Cron `/api/cron/expire-subscriptions` (Bearer `CRON_SECRET`) rodando diariamente.
6. Só então: chave de produção, `ASAAS_ENV=production`, webhook de produção. **Não migrar sem aprovação humana.**

## Anthropic (NEXORA AI)
`src/lib/ai/` (agent, tools, prompt, usage, service) e `POST /api/ai/chat`. Sem chave: 503 "IA pendente de configuração". Ferramentas: `faturamento_periodo`, `clientes_inadimplentes`, `produtos_mais_vendidos`, `despesas_por_categoria`, `pedidos_atrasados`, `estoque_baixo`, `resumo_funil`, `contas_a_pagar`. Limites: 12/min por usuário e cota mensal `plans.ai_messages_month`; consumo em `ai_usage`.

## Sentry (pendente)
Instalar `@sentry/nextjs`, `instrumentation.ts` + `instrumentation-client.ts`, configurar DSN e scrubbing de PII.

## E-mail transacional (pendente)
Convites e contato hoje não enviam e-mail (link copiável / registro no banco). Configurar SMTP no Supabase Auth e um provedor transacional.
