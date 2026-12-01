import "server-only";
import { buildOverpassQuery, OVERPASS_ENDPOINTS, parseOverpass, type Prospect, type ProspectSearch } from "./prospecting";
import { siteUrl } from "./site-url";

export type ProspectResult = { ok: true; items: Prospect[]; source: string } | { ok: false; error: string; details: string[] };

/** Tempo total da busca (fica bem abaixo do limite da função na Vercel). */
const BUDGET_MS = 50_000;
const PER_SERVER_MS = 30_000;

/**
 * Consulta o Overpass (OpenStreetMap). Resultado em cache por 1 dia por busca
 * (respeita a política de uso justo do serviço). Se um servidor recusar, falhar ou
 * demorar, tenta o próximo espelho, sempre dentro de BUDGET_MS no total.
 *
 * Accept: o servidor principal responde 406 a "Accept: application/json"
 * (negociação de conteúdo do Apache), por isso pedimos qualquer tipo.
 */
export async function searchProspects(s: ProspectSearch, budgetMs = BUDGET_MS): Promise<ProspectResult> {
  const query = buildOverpassQuery(s);
  const deadline = Date.now() + budgetMs;
  const details: string[] = [];
  // OVERPASS_URL: só para testes E2E (servidor falso local)
  const endpoints = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : OVERPASS_ENDPOINTS;
  let busy = false;
  let slow = false;
  for (const endpoint of endpoints) {
    const host = new URL(endpoint).host;
    const left = deadline - Date.now();
    if (left < 3_000) break;
    const started = Date.now();
    try {
      const res = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, {
        headers: { Accept: "*/*", "User-Agent": `NEXORA-prospeccao/1.0 (+${siteUrl()})` },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(Math.min(PER_SERVER_MS, left)),
      });
      if (!res.ok) {
        details.push(`${host}: HTTP ${res.status}`);
        if (res.status === 429) busy = true;
        if (res.status === 504) slow = true;
        continue;
      }
      const json = (await res.json()) as { elements?: []; remark?: string };
      if (json.remark && /timed out|runtime error|out of memory/i.test(json.remark) && !json.elements?.length) {
        details.push(`${host}: ${json.remark.slice(0, 120)}`);
        slow = true;
        continue;
      }
      return { ok: true, items: parseOverpass(json, s), source: host };
    } catch (e) {
      const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      details.push(`${host}: ${timedOut ? `sem resposta em ${Math.round((Date.now() - started) / 1000)}s` : e instanceof Error ? e.message : "falhou"}`);
      if (timedOut) slow = true;
    }
  }
  console.warn(`[prospeccao] falhou: ${details.join(" | ")}`);
  const error = busy ? "Os servidores de mapas estão ocupados. Tente de novo em 1 ou 2 minutos."
    : slow ? (s.city ? "Os servidores de mapas estão lentos agora. Tente de novo em alguns minutos." : "A busca no estado inteiro demorou demais. Escolha uma cidade.")
    : "Os servidores de mapas recusaram a busca.";
  return { ok: false, error, details };
}
