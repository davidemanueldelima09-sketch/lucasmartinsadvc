import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { resetProspectCooldown, searchProspects } from "@/lib/prospecting-server";

beforeEach(() => { resetProspectCooldown(); vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const sobral = { uf: "CE", category: "restaurantes", city: "Sobral" };
const ok = () => Response.json({ elements: [{ type: "node", id: 1, tags: { name: "Restaurante Sobral", phone: "88 99999-0000" } }] });

describe("busca no Overpass", () => {
  it("usa POST com data= no corpo, User-Agent descritivo, Referer e Accept amplo", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => { calls.push({ url, init }); return ok(); }));
    const r = await searchProspects(sobral);
    expect(r).toMatchObject({ ok: true, items: [{ name: "Restaurante Sobral", phone: "88999990000" }] });
    const { init } = calls[0];
    const h = init.headers as Record<string, string>;
    expect(init.method).toBe("POST");
    expect(String(init.body)).toMatch(/^data=/);
    expect(h.Accept).toBe("*/*");
    expect(h["User-Agent"]).toMatch(/^NEXORA-prospeccao\/[\d.]+ \(\+https?:\/\//);
    expect(h.Referer).toMatch(/\/admin\/prospeccao$/);
  });

  it("consulta os servidores em paralelo e usa o primeiro que responder; 406 pausa aquele servidor", async () => {
    const hosts: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const host = new URL(url).host;
      hosts.push(host);
      if (host === "overpass-api.de") return new Response("Not Acceptable", { status: 406 });
      if (host === "maps.mail.ru") return ok();
      return new Promise(() => {}); // os outros nunca respondem
    }));
    const r = await searchProspects(sobral);
    expect(r).toMatchObject({ ok: true, source: "maps.mail.ru" });
    expect(hosts).toHaveLength(4);
    hosts.length = 0;
    await searchProspects(sobral);
    expect(hosts).not.toContain("overpass-api.de"); // não insiste depois do 406
  });

  it("devolve erro amigável com detalhes por servidor quando todos falham", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 429 })));
    const r = await searchProspects(sobral);
    expect(r).toMatchObject({ ok: false, error: "Os servidores de mapas estão ocupados. Tente de novo em 1 ou 2 minutos." });
    expect(!r.ok && r.details).toContain("overpass-api.de: HTTP 429");
  });

  it("respeita o tempo total: servidor que não responde não trava a página", async () => {
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_, reject) => {
      init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("timeout"), { name: "AbortError" })));
    })));
    const t0 = Date.now();
    const r = await searchProspects(sobral, 2_000);
    expect(Date.now() - t0).toBeLessThan(4_000);
    expect(r).toMatchObject({ ok: false, error: "Os servidores de mapas estão lentos agora. Tente de novo em alguns minutos." });
  });
});
