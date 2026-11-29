import "server-only";
import { env, isAsaasConfigured } from "@/lib/env";
import { AsaasClient } from "./client";

export { AsaasClient, AsaasError } from "./client";
export type * from "./types";

/** Cliente configurado pelo ambiente. Retorna null quando a integração não está configurada. */
export function asaas(): AsaasClient | null {
  if (!isAsaasConfigured()) return null;
  const e = env();
  return new AsaasClient({ apiKey: e.ASAAS_API_KEY!, env: e.ASAAS_ENV });
}
