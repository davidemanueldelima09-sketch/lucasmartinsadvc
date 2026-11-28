import { Container } from "./section";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <Container className="py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="rounded-lg border border-[#ffe500]/50 bg-warning-soft px-4 py-3 text-[13px] text-warning-ink">
          Modelo de documento — deve ser revisado pelo jurídico antes da publicação em produção.
        </p>
        <h1 className="mt-8 text-[36px] font-semibold tracking-[-0.035em] sm:text-[44px]">{title}</h1>
        <p className="mt-2 text-[13.5px] text-muted">Última atualização: {updated}</p>
        <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-muted [&_h2]:mb-3 [&_h2]:text-[18px] [&_h2]:font-semibold [&_h2]:tracking-[-0.01em] [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:text-foreground [&_ul]:space-y-1.5">
          {children}
        </div>
      </div>
    </Container>
  );
}
