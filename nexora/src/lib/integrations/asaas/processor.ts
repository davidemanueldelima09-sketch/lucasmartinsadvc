import type { AsaasWebhookEvent, AsaasWebhookPayment } from "./events";

/**
 * Processador de eventos do Asaas — puro, sem I/O direto.
 * Toda persistência passa pelo repositório injetado (testável com mocks).
 *
 * Regra de ouro: assinatura só vira `active` com pagamento CONFIRMED/RECEIVED.
 */

export type TxStatus = "pending" | "confirmed" | "received" | "overdue" | "refunded" | "refund_requested" | "chargeback" | "canceled" | "failed";

export type LocalSubscription = {
  id: string;
  organization_id: string;
  cycle: "monthly" | "yearly";
  status: string;
  current_period_end: string | null;
};

export type TxInput = {
  organization_id: string;
  subscription_id: string | null;
  asaas_payment_id: string;
  status: TxStatus;
  raw_status: string;
  billing_type: string | null;
  value: number;
  net_value: number | null;
  due_date: string | null;
  paid_at: string | null;
  invoice_url: string | null;
  description: string | null;
};

export interface BillingRepository {
  findSubscriptionByAsaasId(asaasSubscriptionId: string): Promise<LocalSubscription | null>;
  findLiveSubscriptionByOrg(orgId: string): Promise<LocalSubscription | null>;
  getTransactionStatus(asaasPaymentId: string): Promise<TxStatus | null>;
  upsertTransaction(tx: TxInput): Promise<{ id: string }>;
  upsertInvoice(input: { organization_id: string; payment_transaction_id: string; amount: number; status: "open" | "paid" | "void" | "refunded"; period_start: string | null; period_end: string | null; paid_at: string | null; url: string | null }): Promise<void>;
  updateSubscription(id: string, patch: Record<string, unknown>): Promise<void>;
  notify(orgId: string, n: { kind: "billing" | "success" | "warning" | "danger"; title: string; body: string; href: string }): Promise<void>;
  audit(orgId: string, summary: string, entityId: string): Promise<void>;
}

export type ProcessResult = { status: "processed" | "ignored"; detail: string };

export class ProcessingError extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function mapPaymentStatus(asaasStatus: string, deleted?: boolean): TxStatus {
  if (deleted) return "canceled";
  switch (asaasStatus) {
    case "RECEIVED":
    case "RECEIVED_IN_CASH":
    case "DUNNING_RECEIVED":
      return "received";
    case "CONFIRMED":
      return "confirmed";
    case "OVERDUE":
    case "DUNNING_REQUESTED":
      return "overdue";
    case "REFUNDED":
      return "refunded";
    case "REFUND_REQUESTED":
    case "REFUND_IN_PROGRESS":
      return "refund_requested";
    case "CHARGEBACK_REQUESTED":
    case "CHARGEBACK_DISPUTE":
    case "AWAITING_CHARGEBACK_REVERSAL":
      return "chargeback";
    default:
      return "pending";
  }
}

export function addCycle(fromISO: string, cycle: "monthly" | "yearly"): string {
  const d = new Date(fromISO);
  const day = d.getUTCDate();
  if (cycle === "yearly") d.setUTCFullYear(d.getUTCFullYear() + 1);
  else {
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
  }
  return d.toISOString();
}

const PAID: TxStatus[] = ["confirmed", "received"];
const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

async function resolveSubscription(p: AsaasWebhookPayment, repo: BillingRepository) {
  if (p.subscription) {
    const s = await repo.findSubscriptionByAsaasId(p.subscription);
    if (s) return s;
  }
  if (p.externalReference && UUID.test(p.externalReference)) {
    return repo.findLiveSubscriptionByOrg(p.externalReference);
  }
  return null;
}

function paidAt(p: AsaasWebhookPayment, now: Date) {
  const d = p.clientPaymentDate ?? p.paymentDate ?? p.confirmedDate;
  return d ? new Date(`${d.slice(0, 10)}T12:00:00Z`).toISOString() : now.toISOString();
}

export async function processAsaasEvent(evt: AsaasWebhookEvent, repo: BillingRepository, now = new Date()): Promise<ProcessResult> {
  if (evt.event.startsWith("SUBSCRIPTION_")) {
    if (!evt.subscription) throw new ProcessingError("Evento de assinatura sem objeto subscription");
    if (evt.event === "SUBSCRIPTION_DELETED" || evt.event === "SUBSCRIPTION_INACTIVATED") {
      const sub = await repo.findSubscriptionByAsaasId(evt.subscription.id);
      if (!sub) return { status: "ignored", detail: "assinatura desconhecida" };
      if (sub.status !== "canceled") {
        await repo.updateSubscription(sub.id, { status: "canceled", canceled_at: now.toISOString() });
        await repo.notify(sub.organization_id, { kind: "billing", title: "Assinatura cancelada", body: "Sua assinatura foi encerrada no gateway de pagamento.", href: "/app/configuracoes/assinatura" });
        await repo.audit(sub.organization_id, `Assinatura cancelada (${evt.event})`, sub.id);
      }
      return { status: "processed", detail: "assinatura cancelada" };
    }
    return { status: "ignored", detail: `evento ${evt.event} sem ação` };
  }

  if (!evt.event.startsWith("PAYMENT_")) return { status: "ignored", detail: `evento ${evt.event} sem ação` };
  const p = evt.payment;
  if (!p) throw new ProcessingError("Evento de cobrança sem objeto payment");

  const sub = await resolveSubscription(p, repo);
  if (!sub) {
    // Cobrança avulsa criada fora do NEXORA (sem assinatura e sem referência): não é nossa.
    if (!p.subscription && !p.externalReference) return { status: "ignored", detail: `cobrança avulsa ${p.id} sem vínculo com o NEXORA` };
    // Cobrança de assinatura ainda não conhecida: falha reprocessável (pode ser corrida no checkout).
    throw new ProcessingError(`Cobrança ${p.id} sem assinatura correspondente`);
  }

  const previous = await repo.getTransactionStatus(p.id);
  let status = mapPaymentStatus(p.status, p.deleted);
  if (evt.event === "PAYMENT_DELETED") status = "canceled";
  if (evt.event === "PAYMENT_REPROVED_BY_RISK_ANALYSIS" || evt.event === "PAYMENT_CREDIT_CARD_CAPTURE_REFUSED") status = "failed";
  if (evt.event === "PAYMENT_REFUNDED") status = "refunded";

  const isPaid = PAID.includes(status);
  // Evita regressão: RECEIVED após CONFIRMED mantém "pago"; eventos atrasados de PENDING não desfazem pagamento.
  if (previous && PAID.includes(previous) && (status === "pending" || status === "overdue")) {
    return { status: "ignored", detail: "evento fora de ordem para cobrança já paga" };
  }

  const tx = await repo.upsertTransaction({
    organization_id: sub.organization_id,
    subscription_id: sub.id,
    asaas_payment_id: p.id,
    status,
    raw_status: p.status,
    billing_type: p.billingType ?? null,
    value: p.value,
    net_value: p.netValue ?? null,
    due_date: p.dueDate ?? null,
    paid_at: isPaid ? paidAt(p, now) : null,
    invoice_url: p.invoiceUrl ?? null,
    description: p.description ?? null,
  });

  if (isPaid) {
    const alreadyPaid = previous !== null && PAID.includes(previous);
    if (!alreadyPaid) {
      // Renovação: se o período atual ainda está vigente e a assinatura já estava ativa, estende a partir do fim dele.
      const currentEnd = sub.current_period_end ? new Date(sub.current_period_end) : null;
      const start = sub.status === "active" && currentEnd && currentEnd > now ? currentEnd.toISOString() : now.toISOString();
      const end = addCycle(start, sub.cycle);
      await repo.updateSubscription(sub.id, { status: "active", current_period_start: start, current_period_end: end, trial_ends_at: null });
      await repo.upsertInvoice({ organization_id: sub.organization_id, payment_transaction_id: tx.id, amount: p.value, status: "paid", period_start: start.slice(0, 10), period_end: end.slice(0, 10), paid_at: paidAt(p, now), url: p.invoiceUrl ?? null });
      await repo.notify(sub.organization_id, { kind: "success", title: "Pagamento confirmado", body: `Recebemos ${money(p.value)}. Sua assinatura está ativa até ${new Date(end).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.`, href: "/app/configuracoes/assinatura" });
      await repo.audit(sub.organization_id, `Pagamento ${p.id} confirmado (${p.status}) — assinatura ativa`, sub.id);
      return { status: "processed", detail: "pagamento confirmado" };
    }
    return { status: "processed", detail: "pagamento já registrado" };
  }

  switch (status) {
    case "pending":
      await repo.upsertInvoice({ organization_id: sub.organization_id, payment_transaction_id: tx.id, amount: p.value, status: "open", period_start: null, period_end: null, paid_at: null, url: p.invoiceUrl ?? null });
      return { status: "processed", detail: "cobrança pendente registrada" };
    case "overdue":
      if (["active", "pending", "trialing"].includes(sub.status)) await repo.updateSubscription(sub.id, { status: "past_due" });
      await repo.notify(sub.organization_id, { kind: "danger", title: "Pagamento em atraso", body: `A cobrança de ${money(p.value)} venceu. Regularize para manter o acesso.`, href: "/app/configuracoes/assinatura" });
      await repo.audit(sub.organization_id, `Cobrança ${p.id} vencida — assinatura em atraso`, sub.id);
      return { status: "processed", detail: "assinatura em atraso" };
    case "refunded":
      await repo.upsertInvoice({ organization_id: sub.organization_id, payment_transaction_id: tx.id, amount: p.value, status: "refunded", period_start: null, period_end: null, paid_at: null, url: p.invoiceUrl ?? null });
      await repo.notify(sub.organization_id, { kind: "billing", title: "Pagamento estornado", body: `O valor de ${money(p.value)} foi estornado.`, href: "/app/configuracoes/assinatura" });
      await repo.audit(sub.organization_id, `Cobrança ${p.id} estornada`, sub.id);
      return { status: "processed", detail: "estorno registrado" };
    case "chargeback":
      await repo.updateSubscription(sub.id, { status: "past_due" });
      await repo.notify(sub.organization_id, { kind: "danger", title: "Contestação de pagamento", body: "Recebemos uma contestação (chargeback) desta cobrança.", href: "/app/configuracoes/assinatura" });
      await repo.audit(sub.organization_id, `Chargeback na cobrança ${p.id}`, sub.id);
      return { status: "processed", detail: "chargeback registrado" };
    case "failed":
      await repo.notify(sub.organization_id, { kind: "danger", title: "Pagamento recusado", body: "A operadora recusou o pagamento. Tente outro meio de pagamento.", href: "/app/configuracoes/assinatura" });
      await repo.audit(sub.organization_id, `Cobrança ${p.id} recusada (${evt.event})`, sub.id);
      return { status: "processed", detail: "pagamento recusado" };
    case "canceled":
      await repo.upsertInvoice({ organization_id: sub.organization_id, payment_transaction_id: tx.id, amount: p.value, status: "void", period_start: null, period_end: null, paid_at: null, url: p.invoiceUrl ?? null });
      return { status: "processed", detail: "cobrança removida" };
    default:
      return { status: "processed", detail: `status ${status} registrado` };
  }
}
