import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const COLS = [
  { title: "Produto", links: [["Funcionalidades", "/funcionalidades"], ["Segmentos", "/segmentos"], ["Planos", "/planos"], ["NEXORA AI", "/funcionalidades#ia"]] },
  { title: "Empresa", links: [["Sobre", "/sobre"], ["Contato", "/contato"]] },
  { title: "Legal", links: [["Termos de uso", "/termos"], ["Privacidade e LGPD", "/privacidade"]] },
  { title: "Conta", links: [["Entrar", "/login"], ["Criar conta", "/cadastro"]] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">
            Uma plataforma. Todos os negócios. Gestão inteligente para pequenas e médias empresas brasileiras.
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-subtle">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map(([l, h]) => (
                <li key={h}><Link href={h} className="text-[13.5px] text-muted hover:text-foreground">{l}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-6 text-[12.5px] text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} NEXORA. Todos os direitos reservados.</p>
          <p className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-yellow" /> Dados hospedados com isolamento por empresa e criptografia</p>
        </div>
      </div>
    </footer>
  );
}
