"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { processStoredEvent } from "@/lib/integrations/asaas/webhook";
import { webhookEventSchema } from "@/lib/integrations/asaas/events";
import { supabaseEventStore } from "@/lib/integrations/asaas/store";
import { supabaseBillingRepository } from "@/lib/integrations/asaas/repository";

const UUID = z.string().uuid();

async function audit(actor: string, summary: string, entity: string, entityId?: string, org?: string | null) {
  await createAdminClient().from("audit_logs").insert({ actor_id: actor, organization_id: org ?? null, action: "admin", entity, entity_id: entityId ?? null, summary });
}

function back(path: string, err?: string): never {
  revalidatePath(path);
  redirect(err ? `${path}?erro=${encodeURIComponent(err)}` : `${path}?ok=updated`);
}

export async function setOrganizationStatus(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const status = z.enum(["active", "suspended"]).parse(fd.get("status"));
  const { error } = await createAdminClient().from("organizations").update({ status }).eq("id", id);
  if (error) back(`/admin/empresas/${id}`, "Falha ao atualizar a empresa.");
  await audit(admin.id, `Empresa ${status === "suspended" ? "suspensa" : "reativada"}`, "organizations", id, id);
  back(`/admin/empresas/${id}`);
}

const planSchema = z.object({
  id: UUID,
  price_monthly: z.coerce.number().min(0).max(100000),
  price_yearly: z.coerce.number().min(0).max(1000000),
  max_users: z.coerce.number().int().min(1).max(100000),
  ai_messages_month: z.coerce.number().int().min(0).max(10000000),
  trial_days: z.coerce.number().int().min(0).max(60),
  is_active: z.preprocess((v) => v === "on", z.boolean()),
  is_public: z.preprocess((v) => v === "on", z.boolean()),
});

export async function updatePlan(fd: FormData) {
  const admin = await requireSuperadmin();
  const parsed = planSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) back("/admin/planos", "Valores inválidos.");
  const { id, ...patch } = parsed.data;
  const { error } = await createAdminClient().from("plans").update(patch).eq("id", id);
  if (error) back("/admin/planos", "Falha ao salvar o plano.");
  await audit(admin.id, `Plano atualizado: ${JSON.stringify(patch)}`, "plans", id);
  back("/admin/planos");
}

const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/),
  description: z.string().trim().max(200).optional(),
  kind: z.enum(["percent", "amount"]),
  value: z.coerce.number().positive(),
  max_redemptions: z.preprocess((v) => (v === "" ? null : v), z.coerce.number().int().positive().nullable()),
  valid_until: z.preprocess((v) => (v === "" ? null : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()),
});

export async function createCoupon(fd: FormData) {
  const admin = await requireSuperadmin();
  const p = couponSchema.safeParse(Object.fromEntries(fd));
  if (!p.success || (p.data.kind === "percent" && p.data.value > 100)) back("/admin/cupons", "Dados do cupom inválidos.");
  const d = p.data;
  const { data, error } = await createAdminClient().from("coupons").insert({
    code: d.code, description: d.description || null,
    percent_off: d.kind === "percent" ? Math.round(d.value) : null, amount_off: d.kind === "amount" ? d.value : null,
    max_redemptions: d.max_redemptions, valid_until: d.valid_until ? `${d.valid_until}T23:59:59-03:00` : null,
  }).select("id").single();
  if (error) back("/admin/cupons", error.code === "23505" ? "Já existe um cupom com este código." : "Falha ao criar o cupom.");
  await audit(admin.id, `Cupom criado: ${d.code}`, "coupons", data!.id);
  back("/admin/cupons");
}

export async function toggleCoupon(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const active = fd.get("active") === "true";
  await createAdminClient().from("coupons").update({ is_active: active }).eq("id", id);
  await audit(admin.id, `Cupom ${active ? "reativado" : "desativado"}`, "coupons", id);
  back("/admin/cupons");
}

export async function reprocessWebhook(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const db = createAdminClient();
  const { data: row } = await db.from("asaas_webhook_events").select("event_id, payload, status").eq("id", id).single();
  if (!row || row.status === "processed") back("/admin/webhooks", "Evento não pode ser reprocessado.");
  const evt = webhookEventSchema.safeParse(row.payload);
  if (!evt.success) back("/admin/webhooks", "Payload armazenado é inválido.");
  const out = await processStoredEvent(evt.data, supabaseEventStore(), supabaseBillingRepository());
  await audit(admin.id, `Webhook ${row.event_id} reprocessado → ${String(out.body.status)}`, "asaas_webhook_events", id);
  back("/admin/webhooks", out.body.status === "failed" ? "Reprocessado, mas falhou novamente. Veja o erro." : undefined);
}

export async function setContactStatus(fd: FormData) {
  const admin = await requireSuperadmin();
  const id = UUID.parse(fd.get("id"));
  const status = z.enum(["new", "in_progress", "closed"]).parse(fd.get("status"));
  await createAdminClient().from("contact_requests").update({ status }).eq("id", id);
  await audit(admin.id, `Contato marcado como ${status}`, "contact_requests", id);
  back("/admin/contatos");
}

export async function runExpiration() {
  const admin = await requireSuperadmin();
  const { data } = await createAdminClient().rpc("expire_subscriptions");
  await audit(admin.id, `Expiração de assinaturas executada (${data ?? 0} alteradas)`, "subscriptions");
  back("/admin/assinaturas");
}
