"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/auth/context";
import type { Permission } from "@/lib/auth/permissions";
import { friendlyDbError } from "@/lib/errors";
import { parseDecimal } from "@/lib/resources/schema";

const uuid = z.string().uuid();
const decimal = (min = 0) => z.preprocess(parseDecimal, z.number().min(min));

async function guard(perm: Permission) {
  const ctx = await requireOrg();
  if (!ctx.permissions.has(perm)) redirect("/app?erro=permissao");
  return { ctx, supabase: await createClient() };
}

function back(path: string, error?: { code?: string; message?: string } | null, ok = "done"): never {
  if (error) redirect(`${path}?erro=${encodeURIComponent(friendlyDbError(error))}`);
  revalidatePath(path);
  redirect(`${path}?ok=${ok}`);
}

// ---------------------------------------------------------------------
// Itens de documentos (pedido, orçamento, compra)
// ---------------------------------------------------------------------
const DOCS = {
  order: { table: "order_items", fk: "order_id", perm: "sales.write", path: "/app/vendas/pedidos" },
  quote: { table: "quote_items", fk: "quote_id", perm: "sales.write", path: "/app/vendas/orcamentos" },
  purchase: { table: "purchase_order_items", fk: "purchase_order_id", perm: "purchasing.write", path: "/app/compras/pedidos" },
} as const;
type DocKind = keyof typeof DOCS;

const itemSchema = z.object({
  kind: z.enum(["order", "quote", "purchase"]),
  doc: uuid,
  ref: z.string().regex(/^(p|s):[0-9a-f-]{36}$/i, "Selecione um item"),
  quantity: decimal(0.001),
  unit_price: decimal(0),
  description: z.string().trim().max(200).optional(),
});

export async function addDocumentItem(fd: FormData) {
  const parsed = itemSchema.safeParse(Object.fromEntries(fd));
  const kind = (fd.get("kind") as DocKind) ?? "order";
  const cfg = DOCS[kind] ?? DOCS.order;
  const path = `${cfg.path}/${fd.get("doc")}`;
  if (!parsed.success) back(path, { message: parsed.error.issues[0].message, code: "22023" });
  const { ctx, supabase } = await guard(cfg.perm);
  const { doc, ref, quantity, unit_price } = parsed.data;
  const [type, id] = ref.split(":");

  let description = parsed.data.description ?? "";
  if (!description) {
    const { data } = await supabase.from(type === "p" ? "products" : "services").select("name").eq("id", id).eq("organization_id", ctx.org.id).maybeSingle();
    if (!data) back(path, { code: "P0002", message: "Item não encontrado." });
    description = data.name;
  }

  const row: Record<string, unknown> = { organization_id: ctx.org.id, [cfg.fk]: doc, quantity };
  if (kind === "purchase") {
    if (type !== "p") back(path, { code: "22023", message: "Compras aceitam apenas produtos." });
    Object.assign(row, { product_id: id, unit_cost: unit_price });
  } else {
    Object.assign(row, { [type === "p" ? "product_id" : "service_id"]: id, unit_price, description });
  }
  const { error } = await supabase.from(cfg.table).insert(row as never);
  back(path, error, "updated");
}

export async function removeDocumentItem(fd: FormData) {
  const kind = fd.get("kind") as DocKind;
  const cfg = DOCS[kind];
  const item = uuid.safeParse(fd.get("item"));
  const doc = uuid.safeParse(fd.get("doc"));
  if (!cfg || !item.success || !doc.success) redirect("/app");
  const { ctx, supabase } = await guard(cfg.perm);
  const { error } = await supabase.from(cfg.table).delete().eq("id", item.data).eq("organization_id", ctx.org.id);
  back(`${cfg.path}/${doc.data}`, error, "updated");
}

// ---------------------------------------------------------------------
// Vendas
// ---------------------------------------------------------------------
export async function orderAction(fd: FormData) {
  const id = uuid.parse(fd.get("id"));
  const op = z.enum(["confirm", "cancel", "fulfill"]).parse(fd.get("op"));
  const { ctx, supabase } = await guard("sales.write");
  const path = `/app/vendas/pedidos/${id}`;
  if (op === "confirm") back(path, (await supabase.rpc("confirm_order", { p_org: ctx.org.id, p_order: id })).error);
  if (op === "cancel") back(path, (await supabase.rpc("cancel_order", { p_org: ctx.org.id, p_order: id })).error);
  const { error } = await supabase
    .from("orders")
    .update({ status: "fulfilled", delivered_on: new Date().toISOString().slice(0, 10) })
    .eq("id", id)
    .eq("organization_id", ctx.org.id)
    .eq("status", "confirmed");
  back(path, error);
}

export async function quoteAction(fd: FormData) {
  const id = uuid.parse(fd.get("id"));
  const op = z.enum(["convert", "sent", "approved", "rejected"]).parse(fd.get("op"));
  const { ctx, supabase } = await guard("sales.write");
  const path = `/app/vendas/orcamentos/${id}`;
  if (op === "convert") {
    const { data, error } = await supabase.rpc("convert_quote_to_order", { p_org: ctx.org.id, p_quote: id });
    if (error) back(path, error);
    revalidatePath("/app/vendas/pedidos");
    redirect(`/app/vendas/pedidos/${data}?ok=created`);
  }
  const { error } = await supabase.from("quotes").update({ status: op }).eq("id", id).eq("organization_id", ctx.org.id);
  back(path, error);
}

// ---------------------------------------------------------------------
// Compras e produção
// ---------------------------------------------------------------------
export async function purchaseAction(fd: FormData) {
  const id = uuid.parse(fd.get("id"));
  const op = z.enum(["receive", "approved", "ordered", "canceled"]).parse(fd.get("op"));
  const { ctx, supabase } = await guard("purchasing.write");
  const path = `/app/compras/pedidos/${id}`;
  if (op === "receive") back(path, (await supabase.rpc("receive_purchase_order", { p_org: ctx.org.id, p_po: id })).error);
  const { error } = await supabase.from("purchase_orders").update({ status: op }).eq("id", id).eq("organization_id", ctx.org.id).neq("status", "received");
  back(path, error);
}

export async function productionAction(fd: FormData) {
  const id = uuid.parse(fd.get("id"));
  const op = z.enum(["start", "complete", "cancel"]).parse(fd.get("op"));
  const { ctx, supabase } = await guard("production.write");
  const path = `/app/producao/ordens/${id}`;
  if (op === "complete") back(path, (await supabase.rpc("complete_production_order", { p_org: ctx.org.id, p_id: id })).error);
  const patch = op === "start" ? { status: "in_progress", started_at: new Date().toISOString() } : { status: "canceled" };
  const { error } = await supabase.from("production_orders").update(patch).eq("id", id).eq("organization_id", ctx.org.id).in("status", ["planned", "in_progress"]);
  back(path, error);
}

// ---------------------------------------------------------------------
// Financeiro
// ---------------------------------------------------------------------
export async function settleEntry(fd: FormData) {
  const id = uuid.parse(fd.get("id"));
  const paidOn = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(fd.get("paid_on"));
  const account = uuid.safeParse(fd.get("account_id"));
  const returnTo = String(fd.get("return_to") ?? "/app/financeiro/lancamentos");
  const { ctx, supabase } = await guard("finance.write");
  const { error } = await supabase.rpc("settle_financial_entry", {
    p_org: ctx.org.id,
    p_entry: id,
    p_paid_on: paidOn.success ? paidOn.data : undefined,
    p_account: account.success ? account.data : undefined,
  });
  back(returnTo.startsWith("/app/") ? returnTo : "/app/financeiro/lancamentos", error);
}

// ---------------------------------------------------------------------
// Estoque
// ---------------------------------------------------------------------
const transferSchema = z.object({
  product_id: uuid,
  from: uuid,
  to: uuid,
  quantity: decimal(0.001),
  notes: z.string().max(200).optional(),
});

export async function transferStock(fd: FormData) {
  const parsed = transferSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) back("/app/estoque", { code: "22023", message: "Preencha produto, depósitos e quantidade." });
  const { ctx, supabase } = await guard("inventory.write");
  const d = parsed.data;
  const { error } = await supabase.rpc("transfer_stock", { p_org: ctx.org.id, p_product: d.product_id, p_from: d.from, p_to: d.to, p_quantity: d.quantity, p_notes: d.notes || undefined });
  back("/app/estoque", error);
}

export async function inventoryItem(fd: FormData) {
  const count = uuid.parse(fd.get("count"));
  const path = `/app/estoque/inventarios/${count}`;
  const parsed = z.object({ product_id: uuid, counted_quantity: decimal(0) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) back(path, { code: "22023", message: "Informe produto e quantidade contada." });
  const { ctx, supabase } = await guard("inventory.write");
  const { error } = await supabase
    .from("inventory_count_items")
    .upsert({ organization_id: ctx.org.id, inventory_count_id: count, ...parsed.data }, { onConflict: "inventory_count_id,product_id" });
  back(path, error, "updated");
}

export async function applyInventory(fd: FormData) {
  const count = uuid.parse(fd.get("count"));
  const { ctx, supabase } = await guard("inventory.write");
  const { error } = await supabase.rpc("apply_inventory_count", { p_org: ctx.org.id, p_count: count });
  back(`/app/estoque/inventarios/${count}`, error);
}

// ---------------------------------------------------------------------
// CRM
// ---------------------------------------------------------------------
export async function moveOpportunity(id: string, stageId: string) {
  const ids = z.object({ id: uuid, stageId: uuid }).safeParse({ id, stageId });
  if (!ids.success) return { error: "Dados inválidos" };
  const { ctx, supabase } = await guard("crm.write");
  const { data: stage } = await supabase.from("pipeline_stages").select("kind").eq("id", stageId).eq("organization_id", ctx.org.id).maybeSingle();
  if (!stage) return { error: "Etapa inválida" };
  const { error } = await supabase
    .from("opportunities")
    .update({ stage_id: stageId, closed_at: stage.kind === "open" ? null : new Date().toISOString() })
    .eq("id", id)
    .eq("organization_id", ctx.org.id);
  revalidatePath("/app/crm/funil");
  return error ? { error: friendlyDbError(error) } : { ok: true };
}

const interactionSchema = z.object({
  customer_id: uuid,
  kind: z.enum(["note", "call", "email", "meeting", "whatsapp", "visit"]),
  subject: z.string().trim().min(2, "Informe o assunto").max(200),
  body: z.string().trim().max(4000).optional(),
});

export async function addInteraction(fd: FormData) {
  const parsed = interactionSchema.safeParse(Object.fromEntries(fd));
  const path = `/app/crm/clientes/${fd.get("customer_id")}`;
  if (!parsed.success) back(path, { code: "22023", message: parsed.error.issues[0].message });
  const { ctx, supabase } = await guard("crm.write");
  const { error } = await supabase.from("interactions").insert({ ...parsed.data, organization_id: ctx.org.id });
  back(path, error, "created");
}
