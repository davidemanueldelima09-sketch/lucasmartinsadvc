import { z } from "zod";

/** Áreas que podem incluir cliente pelo cadastro rápido (espelha a policy customers_quick_insert + CRM). */
const QUICK_AREAS = ["crm", "sales", "services"] as const;

/** Pode incluir cliente sem sair do pedido/orçamento/OS? Precisa de escrita em uma área com módulo ativo. */
export function canQuickCreateCustomer(permissions: Set<string>, modules: Set<string>): boolean {
  return QUICK_AREAS.some((a) => permissions.has(`${a}.write`) && modules.has(a));
}

export const quickCustomerSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome (mínimo 2 letras).").max(160, "Nome muito longo."),
  phone: z
    .string()
    .trim()
    .max(30, "Telefone muito longo.")
    .optional()
    .transform((v) => (v ? v : undefined)),
  kind: z.enum(["person", "company"]).default("person"),
});

export type QuickCustomerResult =
  | { ok: true; id: string; name: string }
  | { ok: false; message: string; errors?: Record<string, string> };
