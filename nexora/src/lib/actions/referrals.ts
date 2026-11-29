"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { friendlyDbError } from "@/lib/errors";
import { recordAcceptance } from "@/lib/legal";
import { isValidDocument, onlyDigits } from "@/lib/utils/document";

export type PartnerState = { error?: string; ok?: boolean; fields?: Record<string, string> };

const partnerSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome ou razão social").max(160),
  document: z.string().transform(onlyDigits).refine(isValidDocument, "CPF/CNPJ inválido"),
  pix: z.string().trim().min(3, "Informe a chave PIX").max(140),
  phone: z.string().trim().max(20).optional().transform((v) => (v ? onlyDigits(v) : "")),
  accept: z.literal("on", { message: "Aceite os termos do programa" }),
});

/** Cadastro no programa de parceiros. Fica pendente até a aprovação manual. */
export async function applyPartner(_: PartnerState, fd: FormData): Promise<PartnerState> {
  const user = await requireUser();
  const parsed = partnerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    parsed.error.issues.forEach((i) => (fields[String(i.path[0])] ??= i.message));
    return { error: "Revise os campos.", fields };
  }
  await recordAcceptance(user.id, ["terms", "privacy"]);
  const { error } = await (await createClient()).rpc("apply_partner", {
    p_name: parsed.data.name, p_document: parsed.data.document, p_pix: parsed.data.pix, p_phone: parsed.data.phone || undefined,
  });
  if (error) return { error: friendlyDbError(error) };
  revalidatePath("/parceiro");
  return { ok: true };
}
