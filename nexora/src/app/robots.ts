import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

/** Libera o site público para os buscadores e esconde as áreas logadas. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app", "/admin", "/onboarding", "/api", "/parceiro", "/convite", "/checkout", "/estudio", "/login/verificar"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
