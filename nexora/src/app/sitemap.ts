import type { MetadataRoute } from "next";
import { NICHES } from "@/lib/niches";
import { siteUrl } from "@/lib/site-url";

/** Mapa do site para o Google: páginas públicas e uma página por nicho. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  const pages: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
    ["", 1, "weekly"], ["/funcionalidades", 0.9, "monthly"], ["/segmentos", 0.9, "weekly"], ["/planos", 0.9, "monthly"],
    ["/parceiros", 0.7, "monthly"], ["/sobre", 0.6, "monthly"], ["/contato", 0.6, "yearly"], ["/cadastro", 0.8, "yearly"],
    ["/termos", 0.2, "yearly"], ["/privacidade", 0.2, "yearly"],
  ];
  return [
    ...pages.map(([path, priority, changeFrequency]) => ({ url: `${base}${path}`, lastModified: now, changeFrequency, priority })),
    ...NICHES.map((n) => ({ url: `${base}/segmentos/${n.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
