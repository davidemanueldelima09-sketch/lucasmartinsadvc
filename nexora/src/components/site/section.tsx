import { cn } from "@/lib/utils/cn";
import { MaskReveal } from "./site-effects";

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1240px] px-4 sm:px-6", className)}>{children}</div>;
}

export function Eyebrow({ children, tone = "pink", className }: { children: React.ReactNode; tone?: "pink" | "purple" | "muted" | "light"; className?: string }) {
  return (
    <p className={cn(
      "inline-flex items-center gap-2.5 font-mono text-[11.5px] font-medium uppercase tracking-[0.18em]",
      tone === "pink" && "text-primary-ink",
      tone === "purple" && "text-ai-ink",
      tone === "muted" && "text-muted",
      tone === "light" && "text-navy/65",
      className,
    )}>
      <span className={cn("size-1.5 rounded-[2px]", tone === "purple" ? "bg-ai" : tone === "muted" ? "bg-border-strong" : tone === "light" ? "bg-[#ff168d]" : "bg-primary")} />
      {children}
    </p>
  );
}

/** Título de seção com tipografia display. */
export function SectionTitle({ children, className, as: Tag = "h2" }: { children: React.ReactNode; className?: string; as?: "h1" | "h2" }) {
  return (
    <MaskReveal>
    <Tag className={cn("font-display text-balance text-[34px] font-bold leading-[1.04] tracking-[-0.035em] sm:text-[52px]", className)}>
      {children}
    </Tag>
    </MaskReveal>
  );
}

/** Abertura das páginas internas: título editorial, selo girando e a palavra-chave gigante em contorno deslizando ao fundo. */
export function PageIntro({ eyebrow, title, description, children }: { eyebrow: string; title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode }) {
  const word = `${eyebrow} · `.repeat(6);
  return (
    <section className="site-sky relative overflow-hidden">
      <div className="site-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_80%_at_80%_10%,black,transparent)]" aria-hidden />
      <Container className="relative grid gap-10 pb-28 pt-14 sm:pb-40 sm:pt-20 lg:grid-cols-[1fr_auto]">
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <MaskReveal delay={0.1}><h1 className="font-display mt-6 max-w-4xl text-balance text-[40px] font-bold leading-[0.98] tracking-[-0.04em] text-navy sm:text-[72px]">{title}</h1></MaskReveal>
          {description && <p className="mt-6 max-w-2xl text-pretty text-[16px] leading-relaxed text-navy/70 sm:text-[18px]">{description}</p>}
          {children}
        </div>
        <div className="hidden lg:block">
          <div className="relative grid size-40 place-items-center rounded-full bg-white shadow-[0_30px_70px_-30px_rgba(28,110,164,0.6)]">
            <svg viewBox="0 0 120 120" className="spin-slow absolute inset-2 text-navy/70" aria-hidden>
              <defs><path id="nx-intro-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
              <text className="fill-current font-mono text-[9.6px] uppercase tracking-[0.22em]"><textPath href="#nx-intro-circle">{`nexora · ${eyebrow} · sob medida · `}</textPath></text>
            </svg>
            <span className="size-5 rounded-full bg-[#ff168d] shadow-[0_0_30px_6px_rgba(255,22,141,0.35)]" />
          </div>
        </div>
      </Container>
      <div className="pointer-events-none absolute inset-x-0 bottom-[-0.18em] overflow-hidden" aria-hidden>
        <p className="marquee-track font-display outline-word flex w-max animate-marquee whitespace-nowrap text-[110px] font-semibold uppercase leading-none tracking-[-0.04em] sm:text-[180px]">
          <span>{word}</span><span>{word}</span>
        </p>
      </div>
    </section>
  );
}
