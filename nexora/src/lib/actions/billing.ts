"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOrg, type OrgContext } from "@/lib/auth/context";
import { createAdminClient } from "@/lib/supabase/admin";
import { asaas, AsaasError } from "@/lib/integrations/asaas";
import type { AsaasBillingType } from "@/lib/integrations/asaas/types";
import { rateLimit } from "@/lib/rate-limit";
import { isValidDocument, onlyDigits } from "@/lib/utils/document";
import { recordAcceptance } from "@/lib/legal";
import { WITHDRAWAL_DAYS, withdrawalEligibility } from "@/lib/billing/withdrawal";

export type BillingState = { error?: string; fields?: Record<string, string>; ok?: string };

const checkoutSchema = z.object({
  plan: z.string().regex(/^[a-z0-9_]{2,30}$/),
  cycle: z.enum(["monthly", "yearly"]),
  method: z.enum(["PIX", "BOLETO", "CREDIT_CARD"]),
  document: z.string().transform(onlyDigits).refine(isValidDocument, "CPF/CNPJ inválido"),
  coupon: z.string().trim().toUpperCase().max(30).optional().default(""),
  accept: z.literal("on", { error: "Confirme que leu e aceita as condições da assinatura" }),
});

async function requireBilling(): Promise<OrgContext> {
  const ctx = await requireOrg();
  if (!ctx.permissions.has("billing.manage")) redirect("/app/configuracoes/assinatura?erro=permissao");
  return ctx;
}

async function audit(ctx: OrgContext, summary: string, entityId?: string) {
  await createAdminClient().from("audit_logs").insert({
    organization_id: ctx.org.id, actor_id: ctx.user.id, action: "billing", entity: "subscriptions", entity_id: entityId ?? null, summary,
  });
}

function applyCoupon(price: number, c: { percent_off: number | null; amount_off: number | null } | null) {
  if (!c) return price;
  const v = c.percent_off ? price * (1 - c.percent_off / 100) : price - Number(c.amount_off ?? 0);
  return Math.max(0, Math.round(v * 100) / 100);
}

function friendlyAsaas(e: unknown) {
  if (e instanceof AsaasError) {
    if (e.status && e.status >= 400 && e.status < 500) return `O gateway recusou os dados: ${e.message}`;
    return "O gateway de pagamento está indisponível no momento. Tente novamente em alguns minutos.";
  }
  return "Não foi possível iniciar o pagamento.";
}

/** Contratação ou reativação de plano via Asaas (página de pagamento hospedada pelo Asaas). */
export async function startCheckout(_: BillingState, fd: FormData): Promise<BillingState> {
  const ctx = await requireBilling();
  const client = asaas();
  if (!client) return { error: "Integração Asaas pendente de configuração. Nenhuma cobrança foi gerada." };

  const parsed = checkoutSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    parsed.error.issues.forEach((i) => (fields[String(i.path[0])] ??= i.message));
    return { error: "Revise os dados de cobrança.", fields };
  }
  if (!(await rateLimit(`checkout:${ctx.org.id}`, 5, 600))) return { error: "Muitas tentativas de contratação. Aguarde alguns minutos." };

  await recordAcceptance(ctx.user.id, ["subscription", "terms"], ctx.org.id);
  const db = createAdminClient();
  const { plan: code, cycle, method, document, coupon } = parsed.data;
  const { data: plan } = await db.from("plans").select("id, code, name, rank, price_monthly, price_yearly, is_active").eq("code", code).eq("is_active", true).maybeSingle();
  if (!plan) return { error: "Plano indisponível." };

  const { data: live } = await db.from("subscriptions").select("id, status, asaas_customer_id, asaas_subscription_id, trial_ends_at")
    .eq("organization_id", ctx.org.id).in("status", ["trialing", "pending", "active", "past_due"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (live?.asaas_subscription_id && (live.status === "active" || live.status === "past_due")) {
    return { error: "Sua empresa já tem uma assinatura paga. Use “Alterar plano”." };
  }

  let couponRow: { id: string; percent_off: number | null; amount_off: number | null } | null = null;
  if (coupon) {
    const { data } = await db.from("coupons").select("id, percent_off, amount_off, valid_until, max_redemptions, redemptions").eq("code", coupon).eq("is_active", true).maybeSingle();
    const valid = data && (!data.valid_until || new Date(data.valid_until) > new Date()) && (data.max_redemptions === null || data.redemptions < data.max_redemptions);
    if (!valid) return { error: "Cupom inválido, expirado ou esgotado.", fields: { coupon: "Cupom inválido" } };
    couponRow = data;
  }
  const base = cycle === "yearly" ? Number(plan.price_yearly) : Number(plan.price_monthly);
  const price = applyCoupon(base, couponRow);

  let invoiceUrl: string | null = null;
  try {
    const customer = await client.createOrUpdateCustomer({
      id: live?.asaas_customer_id ?? null, name: ctx.org.name, cpfCnpj: document, email: ctx.user.email, externalReference: ctx.org.id,
    });
    // Se ainda há trial, a primeira cobrança vence no fim da avaliação; senão, hoje.
    const trialEnd = live?.status === "trialing" && live.trial_ends_at && new Date(live.trial_ends_at) > new Date() ? new Date(live.trial_ends_at) : new Date();
    const sub = await client.createSubscription({
      customer: customer.id, billingType: method as AsaasBillingType, value: price, nextDueDate: trialEnd.toISOString().slice(0, 10),
      cycle: cycle === "yearly" ? "YEARLY" : "MONTHLY", description: `NEXORA ${plan.name} (${cycle === "yearly" ? "anual" : "mensal"})`, externalReference: ctx.org.id,
    });
    const patch = {
      plan_id: plan.id, cycle, price, coupon_id: couponRow?.id ?? null, asaas_customer_id: customer.id, asaas_subscription_id: sub.id,
      billing_type: method, cancel_at_period_end: false,
    };
    // Nunca ativa aqui: o status só muda para active pelo webhook de pagamento confirmado.
    if (live) await db.from("subscriptions").update({ ...patch, status: live.status === "trialing" ? "trialing" : "pending" }).eq("id", live.id);
    else await db.from("subscriptions").insert({ ...patch, organization_id: ctx.org.id, status: "pending" });
    await db.from("organizations").update({ document }).eq("id", ctx.org.id).is("document", null);

    // Checkout refeito antes de pagar: cancela no Asaas a assinatura anterior (ainda não paga)
    // para não deixar cobranças órfãs duplicadas.
    const previous = live?.asaas_subscription_id;
    if (previous && previous !== sub.id) {
      try {
        await client.cancelSubscription(previous);
        await audit(ctx, `Assinatura anterior não paga cancelada no Asaas ao refazer o checkout`, previous);
      } catch (err) {
        console.error(JSON.stringify({ level: "error", msg: "asaas_cancel_previous_failed", subscription: previous, error: String(err) }));
        await audit(ctx, `FALHA ao cancelar assinatura anterior no Asaas — cancelar manualmente`, previous);
      }
    }

    // Resgate atômico do cupom só após a assinatura existir no gateway
    if (coupon) await db.rpc("redeem_coupon", { p_code: coupon });
    const payments = await client.listSubscriptionPayments(sub.id);
    invoiceUrl = payments.data[0]?.invoiceUrl ?? null;
    await audit(ctx, `Checkout iniciado: ${plan.name} ${cycle} via ${method} (R$ ${price.toFixed(2)})${couponRow ? ` cupom ${coupon}` : ""}`, sub.id);
  } catch (e) {
    return { error: friendlyAsaas(e) };
  }
  revalidatePath("/app/configuracoes/assinatura");
  if (invoiceUrl && /^https:\/\/([a-z0-9-]+\.)*asaas\.com\//.test(invoiceUrl)) redirect(invoiceUrl);
  return { ok: "Assinatura criada. A cobrança aparecerá no histórico em instantes." };
}

const changeSchema = z.object({ plan: z.string().regex(/^[a-z0-9_]{2,30}$/), cycle: z.enum(["monthly", "yearly"]) });

/** Upgrade/downgrade de assinatura paga: ajusta valor no Asaas (cobranças pendentes inclusive). */
export async function changePlan(_: BillingState, fd: FormData): Promise<BillingState> {
  const ctx = await requireBilling();
  const client = asaas();
  if (!client) return { error: "Integração Asaas pendente de configuração." };
  const parsed = changeSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Plano inválido." };
  if (!(await rateLimit(`plan-change:${ctx.org.id}`, 5, 600))) return { error: "Muitas alterações seguidas. Aguarde alguns minutos." };

  const db = createAdminClient();
  const [{ data: plan }, { data: live }] = await Promise.all([
    db.from("plans").select("id, name, rank, price_monthly, price_yearly").eq("code", parsed.data.plan).eq("is_active", true).maybeSingle(),
    db.from("subscriptions").select("id, asaas_subscription_id, plans!inner(rank, name)").eq("organization_id", ctx.org.id).in("status", ["active", "past_due"]).maybeSingle(),
  ]);
  if (!plan || !live?.asaas_subscription_id) return { error: "Nenhuma assinatura paga para alterar." };
  const price = parsed.data.cycle === "yearly" ? Number(plan.price_yearly) : Number(plan.price_monthly);

  try {
    await client.updateSubscription(live.asaas_subscription_id, { value: price, cycle: parsed.data.cycle === "yearly" ? "YEARLY" : "MONTHLY", updatePendingPayments: true, description: `NEXORA ${plan.name}` });
  } catch (e) {
    return { error: friendlyAsaas(e) };
  }
  await db.from("subscriptions").update({ plan_id: plan.id, price, cycle: parsed.data.cycle }).eq("id", live.id);

  // Downgrade: desativa módulos acima do novo plano
  if (plan.rank < live.plans.rank) {
    const { data: above } = await db.from("modules").select("id").gt("min_plan_rank", plan.rank);
    if (above?.length) await db.from("organization_modules").update({ enabled: false }).eq("organization_id", ctx.org.id).in("module_id", above.map((m) => m.id));
  }
  await audit(ctx, `Plano alterado de ${live.plans.name} para ${plan.name} (${parsed.data.cycle})`, live.id);
  revalidatePath("/app", "layout");
  return { ok: `Plano alterado para ${plan.name}. O novo valor vale a partir da próxima cobrança.` };
}

/** Cancela a renovação: acesso continua até o fim do período pago. */
export async function cancelSubscription(): Promise<void> {
  const ctx = await requireBilling();
  const db = createAdminClient();
  const { data: live } = await db.from("subscriptions").select("id, status, asaas_subscription_id")
    .eq("organization_id", ctx.org.id).in("status", ["trialing", "pending", "active", "past_due"]).maybeSingle();
  if (!live) redirect("/app/configuracoes/assinatura");
  if (live.asaas_subscription_id) {
    const client = asaas();
    if (!client) redirect(`/app/configuracoes/assinatura?erro=${encodeURIComponent("Integração Asaas pendente de configuração.")}`);
    try {
      await client.cancelSubscription(live.asaas_subscription_id);
    } catch (e) {
      redirect(`/app/configuracoes/assinatura?erro=${encodeURIComponent(friendlyAsaas(e))}`);
    }
  }
  if (live.status === "active" || live.status === "past_due") {
    await db.from("subscriptions").update({ cancel_at_period_end: true, canceled_at: new Date().toISOString() }).eq("id", live.id);
  } else {
    await db.from("subscriptions").update({ status: "canceled", canceled_at: new Date().toISOString() }).eq("id", live.id);
  }
  await audit(ctx, "Cancelamento da assinatura solicitado", live.id);
  revalidatePath("/app", "layout");
  redirect("/app/configuracoes/assinatura?ok=updated");
}

/** Desistência em até 7 dias: estorna o pagamento no Asaas, cancela a assinatura e registra tudo. */
export async function withdrawSubscription(): Promise<void> {
  const ctx = await requireBilling();
  const path = "/app/configuracoes/assinatura";
  const eligible = await withdrawalEligibility(ctx.org.id);
  if (!eligible) redirect(`${path}?erro=${encodeURIComponent("O prazo de 7 dias para desistência com reembolso já terminou.")}`);
  const client = asaas();
  if (!client) redirect(`${path}?erro=${encodeURIComponent("Integração Asaas pendente de configuração.")}`);
  const db = createAdminClient();
  const { data: live } = await db.from("subscriptions").select("id, asaas_subscription_id")
    .eq("organization_id", ctx.org.id).in("status", ["pending", "active", "past_due"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  try {
    await client.refundPayment(eligible.asaas_payment_id, "Direito de arrependimento (CDC art. 49) — NEXORA");
    if (live?.asaas_subscription_id) await client.cancelSubscription(live.asaas_subscription_id);
  } catch (e) {
    redirect(`${path}?erro=${encodeURIComponent(friendlyAsaas(e))}`);
  }
  await db.from("payment_transactions").update({ status: "refund_requested" }).eq("id", eligible.id);
  if (live) await db.from("subscriptions").update({ status: "canceled", canceled_at: new Date().toISOString(), cancel_at_period_end: false }).eq("id", live.id);
  await audit(ctx, `Desistência em até ${WITHDRAWAL_DAYS} dias: estorno de R$ ${Number(eligible.value).toFixed(2)} solicitado e assinatura cancelada`, live?.id);
  revalidatePath("/app", "layout");
  redirect(`${path}?ok=updated`);
}
