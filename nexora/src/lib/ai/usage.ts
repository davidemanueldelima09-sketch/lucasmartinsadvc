// Contagem de uso mensal do NEXORA AI (1 linha em ai_usage por pergunta respondida).
type Db = { from: (t: string) => any };

export function monthStartUTC(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export async function monthlyUsage(db: Db, orgId: string, now = new Date()): Promise<number> {
  const { count } = await db
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId)
    .gte("created_at", monthStartUTC(now));
  return count ?? 0;
}

export type LimitCheck = { allowed: boolean; used: number; limit: number; message?: string };

export function checkLimit(used: number, limit: number): LimitCheck {
  if (limit <= 0) return { allowed: false, used, limit, message: "Seu plano não inclui consultas ao NEXORA AI." };
  if (used >= limit) {
    return { allowed: false, used, limit, message: `Você usou as ${limit} consultas do NEXORA AI incluídas no seu plano este mês. Faça upgrade ou aguarde o próximo mês.` };
  }
  return { allowed: true, used, limit };
}
