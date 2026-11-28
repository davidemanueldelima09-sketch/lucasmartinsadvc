import { Container, PageIntro } from "./section";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <PageIntro eyebrow="Legal" title={title} description={`Última atualização: ${updated}`} />
      <Container className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <p className="rounded-2xl border border-[#ffe500]/50 bg-warning-soft px-4 py-3 text-[13px] text-warning-ink">
            Modelo de documento — deve ser revisado pelo jurídico antes da publicação em produção.
          </p>
          <div className="mt-10 space-y-10 text-[15.5px] leading-relaxed text-muted [&_h2]:mb-3 [&_h2]:text-[22px] [&_h2]:font-semibold [&_h2]:tracking-[-0.025em] [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:text-foreground [&_ul]:space-y-1.5">
            {children}
          </div>
        </div>
      </Container>
    </>
  );
}
