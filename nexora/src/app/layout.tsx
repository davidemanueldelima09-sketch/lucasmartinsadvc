import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Providers } from "@/components/app/providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "NEXORA — Gestão inteligente para empresas", template: "%s · NEXORA" },
  description: "Uma plataforma. Todos os negócios. CRM, vendas, financeiro, estoque, produção e IA em um só lugar.",
  applicationName: "NEXORA",
  openGraph: { type: "website", locale: "pt_BR", siteName: "NEXORA" },
  appleWebApp: { capable: true, title: "NEXORA", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1520" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Nonce da CSP (gerado no proxy). Ler headers torna as páginas dinâmicas — necessário para o nonce.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <Providers nonce={nonce}>{children}</Providers>
      </body>
    </html>
  );
}
