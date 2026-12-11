import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "@/lib/rate-limit";

/**
 * Dados legais do NEXORA (Decreto 7.962/2013, LGPD art. 41). Preenchidos por variáveis de ambiente
 * — nunca inventados. Enquanto vazios, o site mostra só o que existe.
 */
export const LEGAL = {
  companyName: process.env.NEXT_PUBLIC_LEGAL_COMPANY_NAME ?? "",
  cnpj: process.env.NEXT_PUBLIC_LEGAL_CNPJ ?? "",
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS ?? "",
  email: process.env.NEXT_PUBLIC_LEGAL_EMAIL ?? "",
  dpoName: process.env.NEXT_PUBLIC_LEGAL_DPO_NAME ?? "",
  dpoEmail: process.env.NEXT_PUBLIC_LEGAL_DPO_EMAIL ?? "",
  city: process.env.NEXT_PUBLIC_LEGAL_CITY ?? "",
};

/** Versões vigentes dos documentos. Ao alterar um texto, atualize a versão (novo aceite é registrado). */
export const LEGAL_VERSIONS = { terms: "2026-11-29", privacy: "2026-11-29", subscription: "2026-11-29" } as const;
export type LegalDocument = keyof typeof LEGAL_VERSIONS;

/**
 * Registra a prova do aceite (quem, qual documento/versão, quando, IP e navegador).
 * Usa service role porque o aceite ocorre no cadastro, antes de existir sessão (formulário público).
 */
export async function recordAcceptance(userId: string, documents: LegalDocument[], organizationId?: string | null) {
  const ip = await clientIp();
  const ua = (await headers()).get("user-agent")?.slice(0, 400) ?? null;
  const rows = documents.map((d) => ({ user_id: userId, organization_id: organizationId ?? null, document: d, version: LEGAL_VERSIONS[d], ip: ip === "0.0.0.0" ? null : ip, user_agent: ua }));
  const { error } = await createAdminClient().from("legal_acceptances").insert(rows as never);
  if (error) console.error(JSON.stringify({ level: "error", msg: "legal_acceptance_failed", error: error.message }));
}
