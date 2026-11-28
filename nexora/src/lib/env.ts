import "server-only";
import { z } from "zod";

/**
 * Variáveis de ambiente do servidor, validadas na primeira leitura.
 * Integrações opcionais (Asaas, IA) retornam `null` quando não configuradas,
 * para que a UI mostre "configuração pendente" em vez de simular dados.
 */
const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_ROOT_DOMAIN: z.string().default("localhost:3000"),
  ASAAS_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  ASAAS_API_KEY: z.string().optional(),
  ASAAS_WEBHOOK_TOKEN: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  NEXORA_AI_MODEL: z.string().default("claude-sonnet-5-5"),
  NEXORA_SUPERADMIN_EMAILS: z.string().optional(),
});

type Env = z.infer<typeof schema>;
let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Configuração de ambiente inválida: ${fields}`);
  }
  cached = parsed.data;
  return cached;
}

export function isAsaasConfigured() {
  const e = env();
  return Boolean(e.ASAAS_API_KEY && e.ASAAS_API_KEY.length > 10);
}

export function isAiConfigured() {
  return Boolean(env().ANTHROPIC_API_KEY);
}

export function superadminEmails(): string[] {
  return (env().NEXORA_SUPERADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
