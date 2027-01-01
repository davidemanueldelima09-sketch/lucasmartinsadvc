import { describe, expect, it } from "vitest";
import { accentInsensitive, buildOverpassQuery, fillTemplate, normalizePhone, parseOverpass, toCsv, validateSearch, whatsappLink } from "@/lib/prospecting";

describe("prospecção", () => {
  it("valida a busca e rejeita UF/segmento inválidos", () => {
    expect(validateSearch({ uf: "pr", category: "padarias", city: " Curitiba " })).toEqual({ uf: "PR", category: "padarias", city: "Curitiba", q: undefined });
    expect(validateSearch({ uf: "XX", category: "padarias" })).toBeNull();
    expect(validateSearch({ uf: "SP", category: "nada" })).toBeNull();
  });

  it("neutraliza aspas e regex da entrada do usuário", () => {
    const s = validateSearch({ uf: "SP", category: "padarias", city: 'São"];out;(.*)', q: "a|b" })!;
    const q = buildOverpassQuery(s);
    expect(q).not.toContain('"];out;');
    expect(q).not.toMatch(/\(\.\*\)|a\|b/);
  });

  it("casa cidade com ou sem acento", () => {
    const re = new RegExp(`^${accentInsensitive("sao paulo")}$`, "i");
    expect(re.test("São Paulo")).toBe(true);
    expect(re.test("Sao Paulo")).toBe(true);
    expect(new RegExp(accentInsensitive("Florianópolis"), "i").test("Florianópolis")).toBe(true);
  });

  it("monta query por estado ou cidade", () => {
    const uf = buildOverpassQuery({ uf: "BA", category: "cafeterias" });
    expect(uf).toContain('area["ISO3166-2"="BR-BA"]');
    expect(uf).toContain('nwr(area.uf)["amenity"="cafe"]["name"]');
    const city = buildOverpassQuery({ uf: "PR", category: "padarias", city: "Curitiba" });
    expect(city).toContain("map_to_area->.cidade");
    expect(city).toContain("nwr(area.cidade)");
  });

  it("normaliza telefones brasileiros", () => {
    expect(normalizePhone("+55 41 99999-8888")).toBe("41999998888");
    expect(normalizePhone("(41) 3333-4444; (41) 99999-0000")).toBe("4133334444");
    expect(normalizePhone("041 3333-4444")).toBe("4133334444");
    expect(normalizePhone("0800 123 4567")).toBeNull();
    expect(normalizePhone("123")).toBeNull();
  });

  it("converte a resposta do mapa, remove duplicados e prioriza WhatsApp", () => {
    const items = parseOverpass({
      elements: [
        { type: "node", id: 1, tags: { name: "Padaria Fixo", phone: "+55 41 3333-4444", "addr:city": "Curitiba" } },
        { type: "node", id: 2, tags: { name: "Padaria Zap", "contact:whatsapp": "+55 41 99999-8888", website: "padariazap.com.br", "contact:instagram": "@padariazap" } },
        { type: "way", id: 3, tags: { name: "Padaria Zap", "contact:whatsapp": "+55 41 99999-8888" } },
        { type: "node", id: 4, tags: { name: "Rede Grande", brand: "Rede", phone: "41 98888-7777" } },
        { type: "node", id: 5, tags: { shop: "bakery" } },
      ],
    }, { uf: "PR", category: "padarias", city: "Curitiba" });
    expect(items.map((p) => p.name)).toEqual(["Padaria Zap", "Rede Grande", "Padaria Fixo"]);
    expect(items[0]).toMatchObject({ phone: "41999998888", phoneKind: "whatsapp", website: "https://padariazap.com.br/", instagram: "https://www.instagram.com/padariazap/", city: "Curitiba" });
    expect(items[1]).toMatchObject({ isChain: true, phoneKind: "celular" });
    expect(items[2].phoneKind).toBe("fixo");
  });

  it("preenche a mensagem e gera link e CSV", () => {
    const msg = fillTemplate("Vi a {empresa} em {cidade}.", { name: "Padaria Zap", city: null });
    expect(msg).toBe("Vi a Padaria Zap em sua cidade.");
    expect(parseOverpass({ elements: [{ type: "node", id: 1, tags: { name: "X" } }] }, { uf: "RJ", category: "padarias", city: "rio de janeiro" })[0].city).toBe("Rio de Janeiro");
    expect(whatsappLink("41999998888", "Olá, tudo bem?")).toBe("https://wa.me/5541999998888?text=Ol%C3%A1%2C%20tudo%20bem%3F");
    const [p] = parseOverpass({ elements: [{ type: "node", id: 9, tags: { name: 'A "B"', phone: "41999998888" } }] }, { uf: "PR", category: "padarias" });
    const csv = toCsv([p], () => "oi");
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain('"A ""B"""');
    expect(csv).toContain("https://wa.me/5541999998888?text=oi");
  });
});
