import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource/instrument-serif/400-italic.css";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-light flex min-h-dvh flex-col overflow-x-clip bg-background">
      <SiteHeader />
      <main className="site-root flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
