import { cn } from "@/lib/utils/cn";

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1200px] px-4 sm:px-6", className)}>{children}</div>;
}

export function Eyebrow({ children, tone = "pink", className }: { children: React.ReactNode; tone?: "pink" | "purple" | "muted"; className?: string }) {
  return (
    <p className={cn(
      "inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.16em]",
      tone === "pink" && "text-primary-ink",
      tone === "purple" && "text-ai-ink",
      tone === "muted" && "text-muted",
      className,
    )}>
      <span className={cn("h-px w-6", tone === "purple" ? "bg-ai" : tone === "muted" ? "bg-border-strong" : "bg-primary")} />
      {children}
    </p>
  );
}

export function PageIntro({ eyebrow, title, description, children }: { eyebrow: string; title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="border-b border-border">
      <Container className="py-16 sm:py-24">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-3xl text-[38px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[56px]">{title}</h1>
        {description && <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-muted sm:text-[17px]">{description}</p>}
        {children}
      </Container>
    </section>
  );
}
