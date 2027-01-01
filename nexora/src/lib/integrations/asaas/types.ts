/** Tipos da API Asaas v3 (subconjunto usado pelo NEXORA). */
export type AsaasBillingType = "UNDEFINED" | "PIX" | "BOLETO" | "CREDIT_CARD";
export type AsaasCycle = "MONTHLY" | "YEARLY";

export type AsaasPaymentStatus =
  | "PENDING" | "RECEIVED" | "CONFIRMED" | "OVERDUE" | "REFUNDED" | "RECEIVED_IN_CASH"
  | "REFUND_REQUESTED" | "REFUND_IN_PROGRESS" | "CHARGEBACK_REQUESTED" | "CHARGEBACK_DISPUTE"
  | "AWAITING_CHARGEBACK_REVERSAL" | "DUNNING_REQUESTED" | "DUNNING_RECEIVED" | "AWAITING_RISK_ANALYSIS";

export type AsaasCustomer = { id: string; name: string; email?: string | null; cpfCnpj?: string | null; externalReference?: string | null };

export type AsaasSubscription = {
  id: string; customer: string; billingType: AsaasBillingType; cycle: AsaasCycle; value: number;
  nextDueDate: string; status: "ACTIVE" | "INACTIVE" | "EXPIRED"; externalReference?: string | null; deleted?: boolean;
};

export type AsaasPayment = {
  id: string; customer: string; subscription?: string | null; value: number; netValue?: number | null;
  status: AsaasPaymentStatus; billingType: AsaasBillingType | string; dueDate: string;
  paymentDate?: string | null; clientPaymentDate?: string | null; confirmedDate?: string | null;
  invoiceUrl?: string | null; bankSlipUrl?: string | null; description?: string | null;
  externalReference?: string | null; deleted?: boolean;
};

export type AsaasList<T> = { object: "list"; hasMore: boolean; totalCount: number; limit: number; offset: number; data: T[] };

export type AsaasPixQrCode = { encodedImage: string; payload: string; expirationDate: string };

export type AsaasTransfer = { id: string; value: number; status: "PENDING" | "BANK_PROCESSING" | "DONE" | "CANCELLED" | "FAILED"; failReason?: string | null; authorized?: boolean };
