import "@fontsource-variable/sora/index.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";

export const metadata = { robots: { index: false, follow: false } };

/** Estúdio interno (renderização do vídeo). Só existe com NEXORA_STUDIO=1 — nunca em produção. */
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div className="site-light">{children}</div>;
}
