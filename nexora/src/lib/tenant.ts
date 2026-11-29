import { RESERVED_SLUGS } from "@/lib/utils/slug";

/**
 * Extrai o slug da organização a partir do host.
 * acme.nexora.app → "acme"; nexora.app / www → null.
 * Em desenvolvimento suporta acme.localhost:3000.
 */
export function orgSlugFromHost(host: string | null, rootDomain: string): string | null {
  if (!host) return null;
  const h = host.toLowerCase().trim();
  const root = rootDomain.toLowerCase().trim();
  if (h === root) return null;
  const candidates = [root, root.replace(/:\d+$/, "")];
  for (const r of candidates) {
    if (h.endsWith(`.${r}`)) {
      const sub = h.slice(0, -(r.length + 1));
      if (!sub || sub.includes(".") || RESERVED_SLUGS.has(sub)) return null;
      return /^[a-z0-9-]{3,40}$/.test(sub) ? sub : null;
    }
  }
  return null;
}
