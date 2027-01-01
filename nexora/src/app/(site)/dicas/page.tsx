import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container, PageIntro } from "@/components/site/section";
import { DICAS, formatDicaDate } from "@/lib/dicas";

export const metadata = {
  title: "Dicas de gestão",
  description: "Artigos práticos para donos de pequenas empresas: fluxo de caixa, estoque, preço, vendas e indicadores — direto ao ponto.",
  alternates: { canonical: "/dicas" },
  openGraph: { title: "Dicas de gestão · NEXORA", description: "Artigos práticos para donos de pequenas empresas.", url: "/dicas" },
};

export default function DicasPage() {
  return (
    <>
      <PageIntro
        eyebrow="Dicas de gestão"
        title={<>Gestão prática para quem toca a empresa no dia a dia.</>}
        description="Artigos curtos e diretos sobre caixa, estoque, preço, vendas e indicadores — para aplicar na sua empresa ainda esta semana."
      />
      <Container className="py-16 sm:py-24">
        {DICAS.length === 0 ? (
          <p className="text-[15px] text-muted">Os primeiros artigos estão a caminho. Volte em breve.</p>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2">
            {DICAS.map((d) => (
              <li key={d.slug}>
                <Link href={`/dicas/${d.slug}`} className="group flex h-full flex-col rounded-2xl border border-border bg-background p-7 transition-colors hover:border-[#ff168d]/50">
                  <p className="font-mono text-[11.5px] uppercase tracking-[0.16em] text-primary-ink">{d.topic}</p>
                  <h2 className="mt-3 text-[22px] font-semibold leading-snug tracking-[-0.02em] text-navy">{d.title}</h2>
                  <p className="mt-3 flex-1 text-[14.5px] leading-relaxed text-muted">{d.description}</p>
                  <p className="mt-6 flex items-center justify-between text-[13px] text-subtle">
                    <span><time dateTime={d.date}>{formatDicaDate(d.date)}</time> · {d.readMinutes} min de leitura</span>
                    <ArrowRight className="size-4 text-[#ff168d] transition-transform group-hover:translate-x-1" />
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-20 flex flex-col items-start justify-between gap-6 border-t border-border pt-10 sm:flex-row sm:items-center">
          <p className="text-[20px] font-semibold tracking-[-0.02em]">Quer colocar isso em prática com menos planilha?</p>
          <Button asChild><Link href="/cadastro">Testar grátis <ArrowRight /></Link></Button>
        </div>
      </Container>
    </>
  );
}
