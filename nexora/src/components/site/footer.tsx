import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";

const COLS = [
  { title: "Produto", links: [["Funcionalidades", "/funcionalidades"], ["Segmentos", "/segmentos"], ["Planos", "/planos"], ["NEXORA AI", "/funcionalidades#ia"]] },
  { title: "Empresa", links: [["Sobre", "/sobre"], ["Contato", "/contato"]] },
  { title: "Legal", links: [["Termos de uso", "/termos"], ["Privacidade e LGPD", "/privacidade"]] },
  { title: "Conta", links: [["Entrar", "/login"], ["Criar conta", "/cadastro"]] },
];

export function SiteFooter() {
  return (
    <footer className="dark relative overflow-hidden bg-[#0b0b0d] text-white">
      <div className="hairline-top absolute inset-x-0 top-0 h-px opacity-60" aria-hidden />
      <div className="mx-auto max-w-[1240px] px-4 pt-16 sm:px-6">
        <div className="grid gap-12 md:grid-cols-[1.5fr_repeat(4,1fr)]">
          <div>
            <Logo inverted />
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-white/50">
              Uma plataforma. Todos os negócios. Gestão inteligente para pequenas e médias empresas brasileiras.
            </p>
            <Link href="/cadastro" className="group mt-7 inline-flex items-center gap-1.5 text-[14px] font-medium text-white">
              Começar grátis por 14 dias
              <ArrowUpRight className="size-4 text-[#ff168d] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/35">{c.title}</p>
              <ul className="mt-5 space-y-3">
                {c.links.map(([l, h]) => (
                  <li key={h}><Link href={h} className="text-[14px] text-white/65 transition-colors hover:text-white">{l}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="font-display pointer-events-none mt-16 select-none text-center text-[22vw] font-semibold leading-[0.78] tracking-[-0.06em] text-white/[0.04] sm:text-[17vw] xl:text-[220px]" aria-hidden>
          NEXORA
        </p>
      </div>
      <div className="border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-6 text-[12.5px] text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} NEXORA. Todos os direitos reservados.</p>
          <p className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-[#ffe500]" /> Dados com isolamento por empresa e criptografia</p>
        </div>
      </div>
    </footer>
  );
}
