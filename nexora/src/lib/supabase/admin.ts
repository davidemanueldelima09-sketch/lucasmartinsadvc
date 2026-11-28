import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Cliente com service_role: IGNORA a RLS.
 * Uso restrito a: webhooks, superadmin (após checagem), rate limit,
 * registro de consumo de IA e formulários públicos.
 * Nunca importe em componentes de cliente.
 */
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
