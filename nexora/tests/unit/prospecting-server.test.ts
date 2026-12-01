import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { searchProspects } from "@/lib/prospecting-server";

afterEach(() => vi.unstubAllGlobals());

describe("busca no Overpass", () => {
  it("não pede application/json (o servidor principal responde 406) e tenta o próximo espelho se um recusar", async () => {
    const calls: { url: string; accept: string }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, accept: (init.headers as Record<string, string>).Accept });
      if (calls.length === 1) return new Response("Not Acceptable", { status: 406 });
      return Response.json({ elements: [{ type: "node", id: 1, tags: { name: "Restaurante Sobral", phone: "88 99999-0000" } }] });
    }));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await searchProspects({ uf: "CE", category: "restaurantes", city: "Sobral" });
    expect(r).toMatchObject({ ok: true, items: [{ name: "Restaurante Sobral", phone: "88999990000" }] });
    expect(calls).toHaveLength(2);
    expect(new URL(calls[0].url).host).not.toBe(new URL(calls[1].url).host);
    expect(calls.every((c) => c.accept === "*/*")).toBe(true);
  });

  it("devolve erro amigável quando todos os espelhos falham", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 429 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await searchProspects({ uf: "CE", category: "restaurantes", city: "Sobral" });
    expect(r).toEqual({ ok: false, error: "Os servidores de mapas estão ocupados. Tente de novo em 1 minuto." });
  });
});
