"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/auth/context";
import { friendlyDbError } from "@/lib/errors";
import { canQuickCreateProduct, quickProductSchema, type QuickProductInput, type QuickProductResult } from "@/lib/products/quick-create";

/** Cadastro rápido de produto (nome + valor) a partir de pedido, orçamento ou compra. */
export async function quickCreateProduct(input: QuickProductInput): Promise<QuickProductResult> {
  const ctx = await requireOrg();
  if (!canQuickCreateProduct(ctx.permissions)) {
    return { ok: false, message: "Você não tem permissão para cadastrar produtos." };
  }
  const parsed = quickProductSchema.safeParse(input);
  if (!parsed.success) {
    const errors: { name?: string; amount?: string } = {};
    for (const i of parsed.error.issues) {
      if (i.path[0] === "name" || i.path[0] === "amount") errors[i.path[0]] ??= i.message;
    }
    return { ok: false, message: "Revise os campos.", errors };
  }
  const { name, amount, field } = parsed.data;
  const supabase = await createClient();
  // organization_id vem SEMPRE do contexto do servidor
  const { data, error } = await supabase
    .from("products")
    .insert({ organization_id: ctx.org.id, name, ...(field === "cost" ? { cost: amount } : { price: amount }) })
    .select("id, name, price, cost")
    .single();
  if (error || !data) return { ok: false, message: friendlyDbError(error) };
  revalidatePath("/app/vendas/produtos");
  return { ok: true, id: data.id, name: data.name, amount: Number(data[field]) };
}
