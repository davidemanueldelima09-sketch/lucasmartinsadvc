import { cn } from "@/lib/utils/cn";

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
      tone === "light" && "text-white/55",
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
    <Tag className={cn("font-display text-balance text-[34px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-[52px]", className)}>
      {children}
    </Tag>
  );
}

/** Faixa escura cinematográfica que abre cada página interna do site. */
export function PageIntro({ eyebrow, title, description, children }: { eyebrow: string; title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="dark relative overflow-hidden bg-[#0b0b0d] text-white">
      <div className="site-grid absolute inset-0 [mask-image:radial-gradient(ellipse_70%_80%_at_50%_0%,black,transparent)]" aria-hidden />
      <div className="site-noise pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[380px] w-[760px] max-w-[160vw] -translate-x-1/2 rounded-[50%] bg-[#ff168d] opacity-[0.14] blur-[120px]" aria-hidden />
      <Container className="relative pb-16 pt-14 sm:pb-24 sm:pt-20">
        <Eyebrow tone="light">{eyebrow}</Eyebrow>
        <h1 className="font-display text-hero-gradient mt-6 max-w-4xl text-balance text-[40px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-[72px]">{title}</h1>
        {description && <p className="mt-6 max-w-2xl text-pretty text-[16px] leading-relaxed text-white/60 sm:text-[18px]">{description}</p>}
        {children}
      </Container>
      <div className="hairline-top absolute inset-x-0 bottom-0 h-px" aria-hidden />
    </section>
  );
}
