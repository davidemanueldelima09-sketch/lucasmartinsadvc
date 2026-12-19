import type {
  AsaasBillingType, AsaasCustomer, AsaasCycle, AsaasList, AsaasPayment, AsaasPixQrCode, AsaasTransfer, AsaasSubscription,
} from "./types";

export class AsaasError extends Error {
  constructor(message: string, public status: number | null, public code: string | null = null, public retryable = false) {
    super(message);
    this.name = "AsaasError";
  }
}

export type AsaasConfig = {
  apiKey: string;
  env: "sandbox" | "production";
  timeoutMs?: number;
  retries?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

export const ASAAS_BASE_URL = {
  sandbox: "https://api-sandbox.asaas.com/v3",
  production: "https://api.asaas.com/v3",
} as const;

/**
 * Cliente HTTP da API Asaas v3.
 * - Autenticação pelo header `access_token` (nunca exposto ao navegador).
 * - Timeout por requisição e retry com backoff exponencial APENAS para 5xx/429/falhas de rede.
 * - Erros 4xx viram AsaasError com a descrição devolvida pela API, sem retry.
 */
export class AsaasClient {
  private base: string;
  private timeoutMs: number;
  private retries: number;
  private fetchImpl: typeof fetch;
  private sleep: (ms: number) => Promise<void>;

  constructor(private cfg: AsaasConfig) {
    if (!cfg.apiKey) throw new AsaasError("ASAAS_API_KEY não configurada", null, "not_configured");
    this.base = ASAAS_BASE_URL[cfg.env];
    this.timeoutMs = cfg.timeoutMs ?? 15000;
    this.retries = cfg.retries ?? 2;
    this.fetchImpl = cfg.fetchImpl ?? fetch;
    this.sleep = cfg.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  async request<T>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown, opts?: { noRetry?: boolean }): Promise<T> {
    let lastErr: AsaasError | null = null;
    const retries = opts?.noRetry ? 0 : this.retries;
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt > 0) await this.sleep(Math.min(4000, 300 * 2 ** (attempt - 1)));
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
      try {
        const res = await this.fetchImpl(`${this.base}${path}`, {
          method,
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "User-Agent": "NEXORA",
            access_token: this.cfg.apiKey,
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: ctrl.signal,
        });
        const text = await res.text();
        const json = text ? safeJson(text) : null;
        if (res.ok) return json as T;
        const first = (json as { errors?: { code?: string; description?: string }[] } | null)?.errors?.[0];
        const retryable = res.status >= 500 || res.status === 429;
        lastErr = new AsaasError(first?.description ?? `Asaas respondeu ${res.status}`, res.status, first?.code ?? null, retryable);
        if (!retryable) throw lastErr;
      } catch (e) {
        if (e instanceof AsaasError && !e.retryable) throw e;
        if (!(e instanceof AsaasError)) {
          const aborted = (e as Error)?.name === "AbortError";
          lastErr = new AsaasError(aborted ? "Tempo de resposta do Asaas excedido" : "Falha de conexão com o Asaas", null, aborted ? "timeout" : "network", true);
        }
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr ?? new AsaasError("Falha desconhecida no Asaas", null);
  }

  // ---------------- Clientes ----------------
  async createOrUpdateCustomer(input: { id?: string | null; name: string; cpfCnpj: string; email?: string | null; phone?: string | null; externalReference: string }) {
    const body = {
      name: input.name, cpfCnpj: input.cpfCnpj, email: input.email ?? undefined, mobilePhone: input.phone ?? undefined,
      externalReference: input.externalReference, notificationDisabled: false,
    };
    if (input.id) return this.request<AsaasCustomer>("PUT", `/customers/${encodeURIComponent(input.id)}`, body);
    return this.request<AsaasCustomer>("POST", "/customers", body);
  }

  // ---------------- Assinaturas ----------------
  createSubscription(input: { customer: string; billingType: AsaasBillingType; value: number; nextDueDate: string; cycle: AsaasCycle; description: string; externalReference: string }) {
    return this.request<AsaasSubscription>("POST", "/subscriptions", input);
  }

  updateSubscription(id: string, input: { value?: number; cycle?: AsaasCycle; billingType?: AsaasBillingType; nextDueDate?: string; description?: string; updatePendingPayments?: boolean }) {
    return this.request<AsaasSubscription>("PUT", `/subscriptions/${encodeURIComponent(id)}`, input);
  }

  getSubscription(id: string) {
    return this.request<AsaasSubscription>("GET", `/subscriptions/${encodeURIComponent(id)}`);
  }

  cancelSubscription(id: string) {
    return this.request<{ deleted: boolean; id: string }>("DELETE", `/subscriptions/${encodeURIComponent(id)}`);
  }

  listSubscriptionPayments(id: string) {
    return this.request<AsaasList<AsaasPayment>>("GET", `/subscriptions/${encodeURIComponent(id)}/payments`);
  }

  // ---------------- Cobranças ----------------
  getPayment(id: string) {
    return this.request<AsaasPayment>("GET", `/payments/${encodeURIComponent(id)}`);
  }

  /** Muda o vencimento de uma cobrança ainda não paga. */
  updatePaymentDueDate(id: string, dueDate: string) {
    return this.request<AsaasPayment>("PUT", `/payments/${encodeURIComponent(id)}`, { dueDate });
  }

  /**
   * Transferência PIX do saldo Asaas para uma chave. NUNCA repete automaticamente:
   * sem resposta, o dinheiro pode ter saído — quem chama trata como "conferir manualmente".
   */
  createPixTransfer(input: { value: number; pixAddressKey: string; pixAddressKeyType: "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "EVP"; description: string }) {
    return this.request<AsaasTransfer>("POST", "/transfers", input, { noRetry: true });
  }

  getTransfer(id: string) {
    return this.request<AsaasTransfer>("GET", `/transfers/${encodeURIComponent(id)}`);
  }

  /** Estorna uma cobrança paga (total). */
  refundPayment(id: string, description: string) {
    return this.request<AsaasPayment>("POST", `/payments/${encodeURIComponent(id)}/refund`, { description });
  }

  getPixQrCode(paymentId: string) {
    return this.request<AsaasPixQrCode>("GET", `/payments/${encodeURIComponent(paymentId)}/pixQrCode`);
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
