import "server-only";
import { buildOverpassQuery, OVERPASS_ENDPOINTS, parseOverpass, type Prospect, type ProspectSearch } from "./prospecting";
import { siteUrl } from "./site-url";

export type ProspectResult = { ok: true; items: Prospect[]; source: string } | { ok: false; error: string; details: string[] };

/** Tempo total da busca (fica bem abaixo do limite da função na Vercel). */
const BUDGET_MS = 50_000;
/** Depois de um 406 (bloqueio por identificação), não insistir no mesmo servidor por 30 min. */
const COOLDOWN_406_MS = 30 * 60_000;
const cooldown = new Map<string, number>();

/** Só para testes. */
export function resetProspectCooldown() {
  cooldown.clear();
}

class Failure extends Error {
  constructor(message: string, public kind: "busy" | "slow" | "refused" | "error") {
    super(message);
  }
}

/**
 * Consulta o Overpass (OpenStreetMap) nos servidores públicos AO MESMO TEMPO e usa a
 * primeira resposta válida (os outros pedidos são cancelados). Resultado em cache por
 * 1 dia por busca (só respostas 200 entram no cache).
 *
 * Formato pedido pelos operadores do overpass-api.de (406 = cliente sem identificação):
 * POST com `data=` no corpo, User-Agent descritivo com o site, Referer e Accept amplo.
 * Depois de um 406 não insistimos no mesmo servidor (insistir leva a bloqueio de IP).
 */
export async function searchProspects(s: ProspectSearch, budgetMs = BUDGET_MS): Promise<ProspectResult> {
  const query = buildOverpassQuery(s);
  const site = siteUrl();
  const details: string[] = [];
  // OVERPASS_URL: só para testes E2E (servidor falso local)
  const all = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : OVERPASS_ENDPOINTS;
  const now = Date.now();
  const endpoints = all.filter((e) => (cooldown.get(new URL(e).host) ?? 0) < now);
  for (const e of all) if (!endpoints.includes(e)) details.push(`${new URL(e).host}: pausado (recusou há pouco)`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("timeout", "TimeoutError")), budgetMs);
  const started = Date.now();

  const attempt = async (endpoint: string) => {
    const host = new URL(endpoint).host;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          Accept: "*/*",
          "User-Agent": `NEXORA-prospeccao/1.1 (+${site}; busca comercial pontual, poucas consultas por dia)`,
          Referer: `${site}/admin/prospeccao`,
        },
        body: new URLSearchParams({ data: query }).toString(),
        cache: "force-cache",
        next: { revalidate: 86400 },
        signal: controller.signal,
      });
      if (!res.ok) {
        if (res.status === 406 || res.status === 403) cooldown.set(host, Date.now() + COOLDOWN_406_MS);
        throw new Failure(`${host}: HTTP ${res.status}`, res.status === 429 ? "busy" : res.status === 504 ? "slow" : res.status === 406 || res.status === 403 ? "refused" : "error");
      }
      const json = (await res.json()) as { elements?: []; remark?: string };
      if (json.remark && /timed out|runtime error|out of memory/i.test(json.remark) && !json.elements?.length) {
        throw new Failure(`${host}: ${json.remark.slice(0, 120)}`, "slow");
      }
      return { host, json };
    } catch (e) {
      if (e instanceof Failure) throw e;
      const aborted = controller.signal.aborted || (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError"));
      throw new Failure(`${host}: ${aborted ? `sem resposta em ${Math.round((Date.now() - started) / 1000)}s` : e instanceof Error ? e.message : "falhou"}`, aborted ? "slow" : "error");
    }
  };

  try {
    if (!endpoints.length) throw new AggregateError([], "nenhum servidor disponível");
    const { host, json } = await Promise.any(endpoints.map(attempt));
    return { ok: true, items: parseOverpass(json, s), source: host };
  } catch (e) {
    const errors = (e instanceof AggregateError ? e.errors : [e]).filter((x): x is Failure => x instanceof Failure);
    details.push(...errors.map((x) => x.message));
    console.warn(`[prospeccao] falhou: ${details.join(" | ")}`);
    const kinds = new Set(errors.map((x) => x.kind));
    const error = kinds.has("busy") ? "Os servidores de mapas estão ocupados. Tente de novo em 1 ou 2 minutos."
      : kinds.has("slow") ? (s.city ? "Os servidores de mapas estão lentos agora. Tente de novo em alguns minutos." : "A busca no estado inteiro demorou demais. Escolha uma cidade.")
      : "Os servidores de mapas recusaram a busca agora. Tente de novo mais tarde.";
    return { ok: false, error, details };
  } finally {
    clearTimeout(timer);
    controller.abort(); // cancela os pedidos que ainda estavam em andamento
  }
}
