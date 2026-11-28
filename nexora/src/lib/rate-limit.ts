import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "0.0.0.0").trim();
}

/**
 * Rate limit distribuído (tabela rate_limits no Postgres).
 * Em caso de falha do banco, falha FECHADO para rotas sensíveis.
 */
export async function rateLimit(key: string, max: number, windowSeconds: number, failOpen = false): Promise<boolean> {
  try {
    const { data, error } = await createAdminClient().rpc("check_rate_limit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
    if (error) return failOpen;
    return Boolean(data);
  } catch {
    return failOpen;
  }
}
