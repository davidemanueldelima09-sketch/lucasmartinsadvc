import { z } from "zod";

/** Payload de webhook do Asaas (v3). Campos extras são preservados (passthrough). */
export const paymentSchema = z
  .object({
    id: z.string().min(1),
    customer: z.string().optional().nullable(),
    subscription: z.string().optional().nullable(),
    value: z.number(),
    netValue: z.number().optional().nullable(),
    status: z.string(),
    billingType: z.string().optional().nullable(),
    dueDate: z.string().optional().nullable(),
    paymentDate: z.string().optional().nullable(),
    clientPaymentDate: z.string().optional().nullable(),
    confirmedDate: z.string().optional().nullable(),
    invoiceUrl: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    externalReference: z.string().optional().nullable(),
    deleted: z.boolean().optional(),
  })
  .passthrough();

export const subscriptionSchema = z
  .object({
    id: z.string().min(1),
    customer: z.string().optional().nullable(),
    status: z.string().optional().nullable(),
    cycle: z.string().optional().nullable(),
    externalReference: z.string().optional().nullable(),
    deleted: z.boolean().optional(),
  })
  .passthrough();

export const webhookEventSchema = z
  .object({
    id: z.string().min(1).max(200),
    event: z.string().regex(/^[A-Z_]{3,80}$/),
    dateCreated: z.string().optional(),
    payment: paymentSchema.optional(),
    subscription: subscriptionSchema.optional(),
  })
  .passthrough();

export type AsaasWebhookEvent = z.infer<typeof webhookEventSchema>;
export type AsaasWebhookPayment = z.infer<typeof paymentSchema>;
