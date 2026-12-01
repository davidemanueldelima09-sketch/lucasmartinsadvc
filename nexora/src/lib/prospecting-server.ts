import "server-only";
import { buildOverpassQuery, OVERPASS_ENDPOINTS, parseOverpass, type Prospect, type ProspectSearch } from "./prospecting";
import { siteUrl } from "./site-url";

export type ProspectResult = { ok: true; items: Prospect[] } | { ok: false; error: string };

/**
 * Consulta o Overpass (OpenStreetMap). Resultado em cache por 1 dia por busca
 * (respeita a política de uso justo do serviço). Se um servidor recusar ou falhar,
 * tenta o próximo espelho.
 *
 * Accept: o servidor principal responde 406 a "Accept: application/json"
 * (negociação de conteúdo do Apache), por isso pedimos qualquer tipo.
 */
export async function searchProspects(s: ProspectSearch): Promise<ProspectResult> {
  const query = buildOverpassQuery(s);
  let lastError = "Não foi possível consultar o mapa agora. Tente de novo em alguns minutos.";
  // OVERPASS_URL: só para testes E2E (servidor falso local)
  const endpoints = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : OVERPASS_ENDPOINTS;
  for (const endpoint of endpoints) {
    const host = new URL(endpoint).host;
    try {
      const res = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, {
        headers: { Accept: "*/*", "User-Agent": `NEXORA-prospeccao/1.0 (+${siteUrl()})` },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) {
        console.warn(`[prospeccao] ${host} respondeu HTTP ${res.status}`);
        lastError = res.status === 429 ? "Os servidores de mapas estão ocupados. Tente de novo em 1 minuto."
          : res.status >= 500 ? "Os servidores de mapas demoraram demais. Tente uma cidade em vez do estado inteiro."
          : `Busca recusada pelos servidores de mapas (HTTP ${res.status}).`;
        continue;
      }
      const json = (await res.json()) as { elements?: []; remark?: string };
      if (json.remark && /timed out|runtime error|out of memory/i.test(json.remark) && !json.elements?.length) {
        console.warn(`[prospeccao] ${host}: ${json.remark.slice(0, 200)}`);
        lastError = "A busca demorou demais. Escolha uma cidade em vez do estado inteiro.";
        continue;
      }
      return { ok: true, items: parseOverpass(json, s) };
    } catch (e) {
      console.warn(`[prospeccao] ${host} falhou: ${e instanceof Error ? e.message : String(e)}`);
      lastError = "Os servidores de mapas não responderam. Tente de novo ou escolha uma cidade.";
    }
  }
  return { ok: false, error: lastError };
}
