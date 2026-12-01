/**
 * Prospecção: busca empresas em qualquer cidade/estado do Brasil a partir de dados
 * públicos do OpenStreetMap (API Overpass — gratuita, sem chave).
 *
 * Só devolve dados comerciais que o próprio estabelecimento publicou no mapa
 * (nome, endereço, telefone, site, e-mail). Nada é enviado daqui: o superadmin
 * abre cada conversa no WhatsApp e envia uma por vez.
 */

export type ProspectCategory = { id: string; label: string; filters: string[] };

/** Segmentos com perfil NEXORA → filtros de tags do OpenStreetMap. */
export const PROSPECT_CATEGORIES: ProspectCategory[] = [
  { id: "padarias", label: "Padarias e confeitarias", filters: ['["shop"~"^(bakery|pastry|confectionery)$"]'] },
  { id: "mercados", label: "Mercados e mercearias", filters: ['["shop"~"^(supermarket|convenience|greengrocer|butcher)$"]'] },
  { id: "restaurantes", label: "Restaurantes e lanchonetes", filters: ['["amenity"~"^(restaurant|fast_food)$"]'] },
  { id: "cafeterias", label: "Cafeterias", filters: ['["amenity"="cafe"]', '["shop"="coffee"]'] },
  { id: "bebidas", label: "Distribuidoras de bebidas", filters: ['["shop"~"^(beverages|alcohol|wine)$"]'] },
  { id: "beleza", label: "Salões de beleza e barbearias", filters: ['["shop"~"^(hairdresser|beauty|cosmetics)$"]'] },
  { id: "roupas", label: "Lojas de roupas e calçados", filters: ['["shop"~"^(clothes|shoes|boutique|fabric)$"]'] },
  { id: "construcao", label: "Materiais de construção", filters: ['["shop"~"^(hardware|doityourself|trade|paint|tiles)$"]'] },
  { id: "automotivo", label: "Autopeças e oficinas", filters: ['["shop"~"^(car_parts|car_repair|tyres|motorcycle)$"]'] },
  { id: "pet", label: "Pet shops e veterinárias", filters: ['["shop"="pet"]', '["amenity"="veterinary"]'] },
  { id: "moveis", label: "Móveis e decoração", filters: ['["shop"~"^(furniture|interior_decoration|kitchen|bed)$"]'] },
  { id: "eletronicos", label: "Eletrônicos e celulares", filters: ['["shop"~"^(electronics|mobile_phone|computer)$"]'] },
  { id: "papelarias", label: "Papelarias e gráficas", filters: ['["shop"~"^(stationery|copyshop)$"]', '["craft"="printer"]'] },
  { id: "oticas", label: "Óticas e joalherias", filters: ['["shop"~"^(optician|jewelry)$"]'] },
  { id: "floriculturas", label: "Floriculturas e presentes", filters: ['["shop"~"^(florist|gift|garden_centre)$"]'] },
  { id: "clinicas", label: "Clínicas e consultórios", filters: ['["amenity"~"^(clinic|dentist)$"]', '["healthcare"~"^(clinic|dentist|physiotherapist)$"]'] },
  { id: "academias", label: "Academias e estúdios", filters: ['["leisure"="fitness_centre"]'] },
  { id: "escolas", label: "Escolas e cursos livres", filters: ['["amenity"~"^(language_school|driving_school|music_school|training)$"]'] },
  { id: "hospedagem", label: "Hotéis e pousadas", filters: ['["tourism"~"^(hotel|guest_house|hostel|motel)$"]'] },
  { id: "lavanderias", label: "Lavanderias", filters: ['["shop"~"^(laundry|dry_cleaning)$"]'] },
  { id: "industria", label: "Indústrias, fábricas e cervejarias", filters: ['["man_made"="works"]', '["craft"~"^(brewery|winery|distillery|confectionery)$"]'] },
  { id: "contabilidade", label: "Escritórios de contabilidade (parceiros)", filters: ['["office"="accountant"]'] },
  { id: "imobiliarias", label: "Imobiliárias", filters: ['["office"="estate_agent"]'] },
];

export const UFS = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"], ["BA", "Bahia"], ["CE", "Ceará"],
  ["DF", "Distrito Federal"], ["ES", "Espírito Santo"], ["GO", "Goiás"], ["MA", "Maranhão"], ["MT", "Mato Grosso"],
  ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"], ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"],
  ["PE", "Pernambuco"], ["PI", "Piauí"], ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"],
  ["RS", "Rio Grande do Sul"], ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"], ["SP", "São Paulo"],
  ["SE", "Sergipe"], ["TO", "Tocantins"],
] as const;

const UF_SET = new Set<string>(UFS.map(([u]) => u));
export const MAX_RESULTS = 300;

export type ProspectSearch = { uf: string; city?: string; category: string; q?: string };

export type Prospect = {
  id: string; // ex.: "node/123"
  name: string;
  category: string;
  address: string | null;
  city: string | null;
  phone: string | null; // só dígitos com DDD (10 ou 11)
  phoneKind: "whatsapp" | "celular" | "fixo" | null;
  website: string | null;
  email: string | null;
  instagram: string | null;
  isChain: boolean;
  osmUrl: string;
};

/** Remove caracteres especiais de regex e aspas (entrada do usuário vai dentro da query). */
function sanitize(text: string) {
  return text.normalize("NFC").replace(/["\\]/g, " ").replace(/[.*+?^${}()|[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Regex que casa o texto com ou sem acento ("sao paulo" → "São Paulo"). */
export function accentInsensitive(text: string) {
  const groups: Record<string, string> = { a: "[aáàâã]", e: "[eéê]", i: "[ií]", o: "[oóôõ]", u: "[uúü]", c: "[cç]" };
  return sanitize(text)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .split("").map((ch) => groups[ch] ?? ch).join("");
}

export function validateSearch(input: Partial<Record<keyof ProspectSearch, string | undefined>>): ProspectSearch | null {
  const uf = (input.uf ?? "").toUpperCase();
  const category = input.category ?? "";
  if (!UF_SET.has(uf) || !PROSPECT_CATEGORIES.some((c) => c.id === category)) return null;
  const city = sanitize(input.city ?? "");
  const q = sanitize(input.q ?? "");
  return { uf, category, city: city || undefined, q: q || undefined };
}

/** Monta a query Overpass QL. Sem cidade, busca no estado inteiro. */
export function buildOverpassQuery(s: ProspectSearch) {
  const cat = PROSPECT_CATEGORIES.find((c) => c.id === s.category);
  if (!cat) throw new Error("Segmento inválido");
  const lines = [`[out:json][timeout:25];`, `area["ISO3166-2"="BR-${s.uf}"]->.uf;`];
  let scope = "uf";
  if (s.city) {
    lines.push(`rel(area.uf)["boundary"="administrative"]["admin_level"="8"]["name"~"^${accentInsensitive(s.city)}$",i];`, `map_to_area->.cidade;`);
    scope = "cidade";
  }
  const name = s.q ? `["name"~"${accentInsensitive(s.q)}",i]` : `["name"]`;
  lines.push("(");
  for (const f of cat.filters) lines.push(`  nwr(area.${scope})${f}${name};`);
  lines.push(");", `out center tags ${MAX_RESULTS};`);
  return lines.join("\n");
}

/** Normaliza telefone brasileiro para só dígitos com DDD (sem +55). */
export function normalizePhone(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const first = raw.split(/[;,/]| ou /)[0];
  let d = first.replace(/\D/g, "");
  if (d.startsWith("0") && (d.length === 11 || d.length === 12)) d = d.slice(1); // 0XX…
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) return null;
  if (/^0[38]00/.test(first.replace(/\D/g, ""))) return null; // 0800/0300 não têm WhatsApp
  if (d[0] === "0" || d[1] === "0") return null; // DDD inválido
  return d;
}

export function formatPhone(d: string) {
  return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
}

export function isMobile(d: string) {
  return d.length === 11 && d[2] === "9";
}

export function whatsappLink(phone: string, message: string) {
  return `https://wa.me/55${phone}?text=${encodeURIComponent(message)}`;
}

/** Troca {empresa} e {cidade} na mensagem modelo. */
export function fillTemplate(template: string, p: Pick<Prospect, "name" | "city">) {
  return template.replace(/\{empresa\}/g, p.name).replace(/\{cidade\}/g, p.city ?? "sua cidade").replace(/\s+([,.!?])/g, "$1").trim();
}

function cleanUrl(raw: string | undefined) {
  if (!raw) return null;
  const v = raw.split(";")[0].trim();
  const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function instagramUrl(raw: string | undefined) {
  if (!raw) return null;
  const v = raw.trim();
  if (/instagram\.com\//i.test(v)) return cleanUrl(v);
  const handle = v.replace(/^@/, "").replace(/[^\w.]/g, "");
  return handle ? `https://www.instagram.com/${handle}/` : null;
}

/** "rio de janeiro" → "Rio de Janeiro" (só para exibir quando o mapa não traz a cidade). */
function titleCity(c: string) {
  return c.toLowerCase().split(" ").map((w, i) => (i > 0 && /^(de|da|do|das|dos|e)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
}

type OsmElement = { type: string; id: number; tags?: Record<string, string> };

/** Converte a resposta do Overpass em prospects (remove duplicados e sem nome). */
export function parseOverpass(json: { elements?: OsmElement[] }, s: ProspectSearch): Prospect[] {
  const label = PROSPECT_CATEGORIES.find((c) => c.id === s.category)?.label ?? s.category;
  const seen = new Set<string>();
  const out: Prospect[] = [];
  for (const el of json.elements ?? []) {
    const t = el.tags ?? {};
    const name = (t.name ?? "").trim();
    if (!name) continue;
    const wa = normalizePhone(t["contact:whatsapp"] ?? t.whatsapp);
    const phone = wa ?? normalizePhone(t["contact:phone"] ?? t.phone ?? t["contact:mobile"] ?? t.mobile);
    const city = t["addr:city"] ?? (s.city ? titleCity(s.city) : null);
    const key = `${name.toLowerCase()}|${phone ?? ""}|${(city ?? "").toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const street = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(", ");
    const address = [street, t["addr:suburb"]].filter(Boolean).join(" · ") || null;
    out.push({
      id: `${el.type}/${el.id}`,
      name,
      category: label,
      address,
      city,
      phone,
      phoneKind: wa ? "whatsapp" : phone ? (isMobile(phone) ? "celular" : "fixo") : null,
      website: cleanUrl(t["contact:website"] ?? t.website),
      email: (t["contact:email"] ?? t.email)?.split(";")[0].trim() || null,
      instagram: instagramUrl(t["contact:instagram"]),
      isChain: Boolean(t.brand || t["brand:wikidata"]),
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    });
  }
  return out.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name, "pt-BR"));
}

/** Quem tem WhatsApp/celular e site aparece primeiro. */
function score(p: Prospect) {
  return (p.phoneKind === "whatsapp" ? 4 : p.phoneKind === "celular" ? 3 : p.phoneKind === "fixo" ? 2 : 0) + (p.website ? 1 : 0) + (p.email ? 0.5 : 0);
}

export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

/** CSV (separador ;, compatível com Excel em pt-BR). */
export function toCsv(rows: Prospect[], message: (p: Prospect) => string) {
  const esc = (v: string | null | undefined) => `"${(v ?? "").replace(/"/g, '""')}"`;
  const head = ["Empresa", "Segmento", "Cidade", "Endereço", "Telefone", "Tipo", "Site", "E-mail", "Instagram", "Fonte", "Mensagem", "Link WhatsApp"];
  const lines = rows.map((p) => {
    const msg = message(p);
    return [p.name, p.category, p.city, p.address, p.phone ? formatPhone(p.phone) : "", p.phoneKind, p.website, p.email, p.instagram, p.osmUrl, msg, p.phone ? whatsappLink(p.phone, msg) : ""].map(esc).join(";");
  });
  return "\uFEFF" + [head.map(esc).join(";"), ...lines].join("\r\n");
}
