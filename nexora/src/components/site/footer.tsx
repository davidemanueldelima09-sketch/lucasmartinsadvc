import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LetterReveal } from "./site-effects";
import { LEGAL } from "@/lib/legal";

const COLS = [
  { title: "Produto", links: [["Funcionalidades", "/funcionalidades"], ["Segmentos", "/segmentos"], ["Planos", "/planos"]] },
  { title: "Empresa", links: [["Sobre", "/sobre"], ["Dicas de gestão", "/dicas"], ["Parceiros", "/parceiros"], ["Contato", "/contato"]] },
  { title: "Legal", links: [["Termos de uso", "/termos"], ["Privacidade e LGPD", "/privacidade"]] },
  { title: "Conta", links: [["Entrar", "/login"], ["Criar conta", "/cadastro"]] },
];

export function SiteFooter() {
  return (
    <footer className="site-sky-flat relative overflow-hidden">
      <div className="hairline-top absolute inset-x-0 top-0 h-px opacity-60" aria-hidden />
      <div className="mx-auto max-w-[1240px] px-4 pt-16 sm:px-6">
        <div className="grid gap-12 md:grid-cols-[1.5fr_repeat(4,1fr)]">
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-navy/60">
              Uma plataforma. Todos os negócios. Gestão inteligente para pequenas e médias empresas brasileiras.
            </p>
            <Link href="/cadastro" className="group mt-7 inline-flex items-center gap-1.5 text-[14px] font-medium text-navy">
              Teste grátis
              <ArrowUpRight className="size-4 text-[#ff168d] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-navy/55">{c.title}</p>
              <ul className="mt-5 space-y-3">
                {c.links.map(([l, h]) => (
                  <li key={h}><Link href={h} className="text-[14px] text-navy/75 transition-colors hover:text-navy">{l}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <LetterReveal text="NEXORA" className="font-display pointer-events-none mt-16 select-none text-[22vw] font-bold leading-[0.85] tracking-[-0.06em] text-white sm:text-[17vw] xl:text-[220px]" />
      </div>
      <div className="border-t border-navy/12">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-6 text-[12.5px] text-navy/55 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} {LEGAL.companyName || "NEXORA"}{LEGAL.cnpj ? ` · CNPJ ${LEGAL.cnpj}` : ""}{LEGAL.address ? ` · ${LEGAL.address}` : ""}{LEGAL.email ? ` · ${LEGAL.email}` : ""}. Todos os direitos reservados.</p>
          <p className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-[#ff168d]" /> Dados com isolamento por empresa e criptografia</p>
        </div>
      </div>
    </footer>
  );
}
