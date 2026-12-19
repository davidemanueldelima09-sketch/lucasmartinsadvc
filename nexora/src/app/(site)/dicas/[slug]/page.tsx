import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container, PageIntro } from "@/components/site/section";
import { DICAS, getDica, formatDicaDate, type DicaBlock } from "@/lib/dicas";
import { siteUrl } from "@/lib/site-url";

export function generateStaticParams() {
  return DICAS.map((d) => ({ slug: d.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const d = getDica((await params).slug);
  if (!d) return {};
  return {
    title: d.title,
    description: d.description,
    alternates: { canonical: `/dicas/${d.slug}` },
    openGraph: { type: "article", title: d.title, description: d.description, url: `/dicas/${d.slug}`, publishedTime: d.date },
  };
}

function block(b: DicaBlock, i: number) {
  switch (b.type) {
    case "h2":
      return <h2 key={i} className="font-display mt-12 text-[26px] font-bold leading-tight tracking-[-0.03em] text-navy">{b.text}</h2>;
    case "ul":
      return <ul key={i} className="mt-5 list-disc space-y-2.5 pl-6 marker:text-[#ff168d]">{b.items.map((t) => <li key={t}>{t}</li>)}</ul>;
    case "ol":
      return <ol key={i} className="mt-5 list-decimal space-y-2.5 pl-6 marker:font-semibold marker:text-[#ff168d]">{b.items.map((t) => <li key={t}>{t}</li>)}</ol>;
    case "note":
      return <p key={i} className="mt-5 rounded-xl border border-border bg-surface-2 px-4 py-3 text-[14px] text-muted">{b.text}</p>;
    default:
      return <p key={i} className="mt-5">{b.text}</p>;
  }
}

export default async function DicaPage({ params }: { params: Promise<{ slug: string }> }) {
  const d = getDica((await params).slug);
  if (!d) notFound();
  const others = DICAS.filter((o) => o.slug !== d.slug).slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: d.title,
    description: d.description,
    datePublished: d.date,
    inLanguage: "pt-BR",
    mainEntityOfPage: `${siteUrl()}/dicas/${d.slug}`,
    publisher: { "@type": "Organization", name: "NEXORA" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageIntro eyebrow={d.topic} title={d.title} description={d.description}>
        <p className="mt-6 text-[13.5px] text-navy/60"><time dateTime={d.date}>{formatDicaDate(d.date)}</time> · {d.readMinutes} min de leitura</p>
      </PageIntro>
      <Container className="py-16 sm:py-20">
        <article className="mx-auto max-w-[720px] text-pretty text-[16.5px] leading-[1.75] text-navy/85">
          <Link href="/dicas" className="inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-navy"><ArrowLeft className="size-4" /> Todas as dicas</Link>
          {d.body.map(block)}
          <aside className="mt-14 rounded-2xl bg-surface-2 p-7 ring-1 ring-border">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.16em] text-primary-ink">Como o NEXORA ajuda</p>
            <p className="mt-3">{d.nexora}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild><Link href="/cadastro">Fazer o teste grátis <ArrowRight /></Link></Button>
              <Button asChild variant="outline"><Link href="/funcionalidades">Ver funcionalidades</Link></Button>
            </div>
          </aside>
        </article>
        {others.length > 0 && (
          <section className="mx-auto mt-20 max-w-[720px] border-t border-border pt-10">
            <h2 className="text-[18px] font-semibold">Leia também</h2>
            <ul className="mt-4 space-y-3">
              {others.map((o) => (
                <li key={o.slug}><Link href={`/dicas/${o.slug}`} className="text-[15px] text-navy underline decoration-[#ff168d]/40 underline-offset-4 hover:decoration-[#ff168d]">{o.title}</Link></li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
