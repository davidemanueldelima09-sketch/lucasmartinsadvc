/** Endereço público do site (sem barra no fim). Usado no sitemap, robots e links canônicos. */
export function siteUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://nexora-app-black.vercel.app").replace(/\/$/, "");
}
