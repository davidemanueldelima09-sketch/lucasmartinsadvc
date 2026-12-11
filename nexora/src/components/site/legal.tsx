import Link from "next/link";
import { LEGAL } from "@/lib/legal";
import { Container, PageIntro } from "./section";

export function LegalPage({ title, updated, version, children }: { title: string; updated: string; version: string; children: React.ReactNode }) {
  return (
    <>
      <PageIntro eyebrow="Legal" title={title} description={`Última atualização: ${updated} · versão ${version}`} />
      <Container className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <nav className="flex flex-wrap gap-2 text-[13px]" aria-label="Documentos legais">
            {[["/termos", "Termos de uso"], ["/privacidade", "Política de privacidade"], ["/privacidade#cookies", "Cookies"], ["/privacidade#direitos", "Seus direitos (LGPD)"]].map(([h, l]) => (
              <Link key={h} href={h} className="rounded-full border border-border px-3 py-1.5 text-muted hover:border-border-strong hover:text-foreground">{l}</Link>
            ))}
          </nav>
          <div className="mt-10 space-y-10 text-[15.5px] leading-relaxed text-muted [&_a]:font-medium [&_a]:text-primary-ink [&_a]:underline [&_h2]:mb-3 [&_h2]:scroll-mt-24 [&_h2]:text-[22px] [&_h2]:font-semibold [&_h2]:tracking-[-0.025em] [&_h2]:text-foreground [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-[16px] [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_p+p]:mt-3 [&_strong]:text-foreground [&_table]:w-full [&_table]:text-[14px] [&_td]:border-t [&_td]:border-border [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_th]:pb-2 [&_th]:pr-3 [&_th]:text-left [&_th]:font-semibold [&_th]:text-foreground [&_ul]:mt-2 [&_ul]:space-y-1.5">
            {children}
          </div>
        </div>
      </Container>
    </>
  );
}

/** Identificação do fornecedor com os dados cadastrados (nunca inventados). */
export function Provider() {
  const parts = [LEGAL.companyName, LEGAL.cnpj && `CNPJ ${LEGAL.cnpj}`, LEGAL.address].filter(Boolean);
  return parts.length ? <strong>{parts.join(", ")}</strong> : <strong>NEXORA</strong>;
}

export function ContactLine() {
  return LEGAL.email ? <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> : <Link href="/contato">página de contato</Link>;
}

export function DpoLine() {
  if (LEGAL.dpoEmail) return <>{LEGAL.dpoName ? `${LEGAL.dpoName} — ` : ""}<a href={`mailto:${LEGAL.dpoEmail}`}>{LEGAL.dpoEmail}</a></>;
  return <>pela <Link href="/contato">página de contato</Link>, começando a mensagem com “Privacidade/LGPD”</>;
}
