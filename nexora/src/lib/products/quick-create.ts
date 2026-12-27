import { z } from "zod";
import { parseDecimal } from "@/lib/resources/schema";

/** Pode incluir produto sem sair do pedido? Mesma regra do cadastro completo (policy products_tenant_insert). */
export function canQuickCreateProduct(permissions: ReadonlySet<string>): boolean {
  return permissions.has("catalog.write");
}

export const quickProductSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome (mínimo 2 letras).").max(160, "Nome muito longo."),
  /** Preço de venda (pedido/orçamento) ou custo (compra), conforme `field`. */
  amount: z.preprocess(
    parseDecimal,
    z.number({ error: "Informe um valor, ex.: 12,50." }).min(0, "O valor não pode ser negativo.").max(999_999_999, "Valor muito alto."),
  ),
  field: z.enum(["price", "cost"]).default("price"),
});

export type QuickProductInput = { name: string; amount: string; field?: "price" | "cost" };

export type QuickProductResult =
  | { ok: true; id: string; name: string; amount: number }
  | { ok: false; message: string; errors?: { name?: string; amount?: string } };
