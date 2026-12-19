import "@fontsource-variable/sora/index.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { ScrollProgress, SiteFx } from "@/components/site/site-effects";
import { CookieNotice } from "@/components/site/cookie-notice";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-light flex min-h-dvh flex-col overflow-x-clip bg-background">
      <ScrollProgress />
      <SiteFx />
      <SiteHeader />
      <main className="site-root flex-1">{children}</main>
      <SiteFooter />
      <CookieNotice />
    </div>
  );
}
