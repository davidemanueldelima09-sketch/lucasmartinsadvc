import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { searchProspects } from "@/lib/prospecting-server";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const sobral = { uf: "CE", category: "restaurantes", city: "Sobral" };

describe("busca no Overpass", () => {
  it("não pede application/json (o servidor principal responde 406) e tenta o próximo espelho se um recusar", async () => {
    const calls: { url: string; accept: string }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, accept: (init.headers as Record<string, string>).Accept });
      if (calls.length === 1) return new Response("Not Acceptable", { status: 406 });
      return Response.json({ elements: [{ type: "node", id: 1, tags: { name: "Restaurante Sobral", phone: "88 99999-0000" } }] });
    }));
    const r = await searchProspects(sobral);
    expect(r).toMatchObject({ ok: true, items: [{ name: "Restaurante Sobral", phone: "88999990000" }] });
    expect(calls).toHaveLength(2);
    expect(new URL(calls[0].url).host).not.toBe(new URL(calls[1].url).host);
    expect(calls.every((c) => c.accept === "*/*")).toBe(true);
  });

  it("devolve erro amigável com detalhes por servidor quando todos falham", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 429 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await searchProspects(sobral);
    expect(r).toMatchObject({ ok: false, error: "Os servidores de mapas estão ocupados. Tente de novo em 1 ou 2 minutos." });
    expect(!r.ok && r.details[0]).toBe("overpass-api.de: HTTP 429");
  });

  it("respeita o tempo total: servidor que não responde não trava a página", async () => {
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_, reject) => {
      init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("timeout"), { name: "TimeoutError" })));
    })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const t0 = Date.now();
    const r = await searchProspects(sobral, 4_000);
    expect(Date.now() - t0).toBeLessThan(6_000);
    expect(r).toMatchObject({ ok: false, error: "Os servidores de mapas estão lentos agora. Tente de novo em alguns minutos." });
  });
});
