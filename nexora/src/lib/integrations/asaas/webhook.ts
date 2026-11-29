import { timingSafeEqual, createHash } from "node:crypto";
import { webhookEventSchema, type AsaasWebhookEvent } from "./events";
import { processAsaasEvent, type BillingRepository } from "./processor";

/** Compara tokens em tempo constante (hash para igualar comprimentos). */
export function tokenMatches(received: string | null, expected: string | undefined): boolean {
  if (!received || !expected || expected.length < 16) return false;
  const a = createHash("sha256").update(received).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export interface EventStore {
  /** Insere o evento; retorna false se o event_id já existia (duplicado). */
  insert(evt: AsaasWebhookEvent, raw: unknown): Promise<boolean>;
  markProcessing(eventId: string): Promise<void>;
  mark(eventId: string, status: "processed" | "ignored" | "failed", error?: string): Promise<void>;
}

export type WebhookOutcome = { http: number; body: Record<string, unknown> };

/**
 * Fluxo do webhook:
 * 1. valida o token do header `asaas-access-token`;
 * 2. valida o payload;
 * 3. PERSISTE o evento (idempotência pelo id oficial do evento);
 * 4. processa e marca processed/ignored/failed.
 * Responde 200 após persistir mesmo se o processamento falhar: o evento fica
 * `failed` e pode ser reprocessado pelo superadmin sem depender da fila do Asaas
 * (evita que o Asaas pause a fila de webhooks por erros 5xx repetidos).
 */
export async function handleAsaasWebhook(opts: {
  token: string | null;
  expectedToken: string | undefined;
  rawBody: string;
  store: EventStore;
  repo: BillingRepository;
  now?: Date;
}): Promise<WebhookOutcome> {
  if (!tokenMatches(opts.token, opts.expectedToken)) return { http: 401, body: { error: "unauthorized" } };

  let json: unknown;
  try {
    json = JSON.parse(opts.rawBody);
  } catch {
    return { http: 400, body: { error: "invalid_json" } };
  }
  const parsed = webhookEventSchema.safeParse(json);
  if (!parsed.success) return { http: 400, body: { error: "invalid_payload" } };
  const evt = parsed.data;

  const inserted = await opts.store.insert(evt, json);
  if (!inserted) return { http: 200, body: { received: true, duplicate: true } };

  return processStoredEvent(evt, opts.store, opts.repo, opts.now);
}

export async function processStoredEvent(evt: AsaasWebhookEvent, store: EventStore, repo: BillingRepository, now?: Date): Promise<WebhookOutcome> {
  await store.markProcessing(evt.id);
  try {
    const res = await processAsaasEvent(evt, repo, now);
    await store.mark(evt.id, res.status);
    return { http: 200, body: { received: true, status: res.status } };
  } catch (e) {
    await store.mark(evt.id, "failed", (e as Error).message.slice(0, 500));
    return { http: 200, body: { received: true, status: "failed" } };
  }
}
