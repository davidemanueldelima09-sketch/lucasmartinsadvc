import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container, PageIntro } from "@/components/site/section";

export const metadata = { title: "Sobre", description: "Por que o NEXORA existe e como construímos o produto." };

const PRINCIPLES = [
  ["Um dado, um lugar", "O cliente cadastrado no CRM é o mesmo do pedido, da cobrança e do relatório. Nada é digitado duas vezes."],
  ["Simples por padrão", "Cada empresa ativa apenas os módulos que usa. Uma oficina não precisa enxergar ficha técnica de produção."],
  ["Segurança no banco, não na tela", "O isolamento entre empresas é garantido por políticas no próprio banco de dados e testado a cada versão."],
  ["Feito para o Brasil", "PIX, boleto, CPF/CNPJ, LGPD e o jeito de trabalhar das pequenas e médias empresas brasileiras."],
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="Sobre o NEXORA"
        title={<>Gestão de verdade não deveria exigir cinco sistemas e uma planilha.</>}
        description="Pequenas e médias empresas costumam juntar um CRM, um emissor, um controle de estoque e uma planilha de caixa que não conversam entre si. O NEXORA nasceu para ser o lugar único onde essas informações se encontram."
      />
      <Container className="py-16 sm:py-24">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-subtle">Como construímos</h2>
        <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2">
          {PRINCIPLES.map(([t, d], i) => (
            <div key={t} className="bg-background p-8">
              <span className="font-mono text-[13px] text-primary-ink">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-[20px] font-semibold tracking-[-0.02em]">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-[28px] font-semibold tracking-[-0.03em]">Feito no Brasil, para a rotina brasileira.</h2>
          </div>
          <div className="space-y-4 text-[15.5px] leading-relaxed text-muted">
            <p>CPF e CNPJ validados, cobrança por PIX e boleto, DRE gerencial no formato que o contador reconhece e linguagem do dia a dia de quem vende, compra e presta serviço.</p>
            <p>A plataforma é multiempresa: quem administra mais de um negócio troca de ambiente em um clique, com permissões independentes em cada um.</p>
          </div>
        </div>

        <div className="mt-20 flex flex-col items-start justify-between gap-6 border-t border-border pt-10 sm:flex-row sm:items-center">
          <p className="text-[20px] font-semibold tracking-[-0.02em]">Quer conhecer de perto?</p>
          <div className="flex gap-2">
            <Button asChild variant="outline"><Link href="/contato">Falar com a equipe</Link></Button>
            <Button asChild><Link href="/cadastro">Testar grátis <ArrowRight /></Link></Button>
          </div>
        </div>
      </Container>
    </>
  );
}
