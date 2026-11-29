import "@fontsource-variable/sora/index.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-light grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Link href="/" className="w-fit"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-[12px] text-subtle">© {new Date().getFullYear()} NEXORA Tecnologia · <Link href="/privacidade" className="hover:text-foreground">Privacidade</Link></p>
      </div>
      <aside className="relative hidden overflow-hidden site-sky lg:block">
        <div className="site-grid-light absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
        <div className="absolute -right-24 -top-24 size-[420px] rounded-full bg-[#ff168d] opacity-[0.1] blur-[120px]" />
        <div className="absolute -bottom-32 left-10 size-[360px] rounded-full bg-[#4aa8e0] opacity-[0.2] blur-[120px]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-navy">
          <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-navy/60">Business Management Platform</p>
          <div>
            <p className="text-[34px] font-semibold leading-[1.1] tracking-[-0.03em]">
              Uma plataforma.<br />Todos os negócios.<br /><span className="text-[#ff168d]">Gestão inteligente.</span>
            </p>
            <div className="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-navy/12 bg-navy/10">
              {[["CRM", "ao caixa"], ["15+", "módulos"], ["LGPD", "dados protegidos"]].map(([a, b]) => (
                <div key={a} className="bg-white/55 px-4 py-4">
                  <p className="text-lg font-semibold">{a}</p>
                  <p className="text-[12px] text-navy/60">{b}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="max-w-sm text-[13px] leading-relaxed text-navy/60">
            Dados isolados por empresa, criptografia em trânsito e em repouso, trilha de auditoria completa e conformidade com a LGPD.
          </p>
        </div>
      </aside>
    </div>
  );
}
