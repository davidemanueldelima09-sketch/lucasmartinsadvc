export function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export const RESERVED_SLUGS = new Set([
  "www", "app", "api", "admin", "auth", "mail", "status", "docs", "blog", "help",
  "suporte", "nexora", "static", "cdn", "dashboard",
]);

export function isValidSlug(slug: string) {
  return /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(slug) && !RESERVED_SLUGS.has(slug);
}

/**
 * Endereço interno gerado a partir do nome da empresa (o campo não aparece no cadastro enquanto
 * o domínio próprio não existe). Sempre devolve um slug válido; `suffix` resolve colisões.
 */
export function slugFromName(name: string, suffix?: string) {
  let base = slugify(name);
  if (!base) base = "empresa";
  if (base.length < 3 || RESERVED_SLUGS.has(base)) base = `${base}-empresa`.slice(0, 40).replace(/-+$/g, "");
  if (!suffix) return base;
  const tail = `-${suffix}`;
  return `${base.slice(0, 40 - tail.length).replace(/-+$/g, "")}${tail}`;
}
