import "server-only";
import { buildOverpassQuery, OVERPASS_ENDPOINTS, parseOverpass, type Prospect, type ProspectSearch } from "./prospecting";
import { siteUrl } from "./site-url";

export type ProspectResult = { ok: true; items: Prospect[] } | { ok: false; error: string };

/**
 * Consulta o Overpass (OpenStreetMap). Resultado em cache por 1 dia por busca
 * (respeita a política de uso justo do serviço). Tenta um espelho se o principal falhar.
 */
export async function searchProspects(s: ProspectSearch): Promise<ProspectResult> {
  const query = buildOverpassQuery(s);
  let lastError = "Não foi possível consultar o mapa agora.";
  // OVERPASS_URL: só para testes E2E (servidor falso local)
  const endpoints = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : OVERPASS_ENDPOINTS;
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, {
        headers: { Accept: "application/json", "User-Agent": `NEXORA-prospeccao/1.0 (+${siteUrl()})` },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(70_000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastError = res.status === 429 ? "O serviço de mapas está ocupado. Tente de novo em 1 minuto." : "O serviço de mapas demorou demais. Tente uma cidade em vez do estado inteiro.";
        continue;
      }
      if (!res.ok) return { ok: false, error: `Busca recusada pelo serviço de mapas (HTTP ${res.status}).` };
      const json = (await res.json()) as { elements?: []; remark?: string };
      if (json.remark && /timed out|runtime error/i.test(json.remark) && !json.elements?.length) {
        lastError = "A busca no estado inteiro demorou demais. Escolha uma cidade.";
        continue;
      }
      return { ok: true, items: parseOverpass(json, s) };
    } catch {
      lastError = "O serviço de mapas não respondeu. Tente de novo ou escolha uma cidade.";
    }
  }
  return { ok: false, error: lastError };
}
