"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/auth/context";
import { friendlyDbError } from "@/lib/errors";
import { canQuickCreateCustomer, quickCustomerSchema, type QuickCustomerResult } from "@/lib/customers/quick-create";

/**
 * Cadastro rápido de cliente a partir de pedido, orçamento, contrato ou OS.
 * Funciona também em nichos sem o módulo CRM (policy customers_quick_insert).
 */
export async function quickCreateCustomer(input: { name: string; phone?: string; kind?: string }): Promise<QuickCustomerResult> {
  const ctx = await requireOrg();
  if (!canQuickCreateCustomer(ctx.permissions, ctx.modules)) {
    return { ok: false, message: "Você não tem permissão para cadastrar clientes." };
  }
  const parsed = quickCustomerSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0] ?? "name")] ??= i.message;
    return { ok: false, message: "Revise os campos.", errors };
  }
  const supabase = await createClient();
  // organization_id vem SEMPRE do contexto do servidor
  const { data, error } = await supabase
    .from("customers")
    .insert({ organization_id: ctx.org.id, name: parsed.data.name, phone: parsed.data.phone ?? null, kind: parsed.data.kind, status: "active" })
    .select("id, name")
    .single();
  if (error?.code === "42501" && !ctx.modules.has("crm")) {
    // Enquanto a liberação do cadastro pelo pedido não estiver no banco, orienta o caminho que já funciona
    return { ok: false, message: "Para cadastrar clientes, ative o módulo CRM em Configurações → Módulos." };
  }
  if (error || !data) return { ok: false, message: friendlyDbError(error) };
  revalidatePath("/app/crm/clientes");
  return { ok: true, id: data.id, name: data.name };
}
