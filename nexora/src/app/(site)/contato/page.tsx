import { Clock, LifeBuoy, MessagesSquare } from "lucide-react";
import { Container, Eyebrow } from "@/components/site/section";
import { ContactForm } from "@/components/site/contact-form";

export const metadata = { title: "Contato", description: "Fale com a equipe do NEXORA." };

export default function ContactPage() {
  return (
    <Container className="grid gap-12 py-16 sm:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
      <div>
        <Eyebrow>Contato</Eyebrow>
        <h1 className="mt-5 text-[38px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[52px]">Fale com a gente.</h1>
        <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">Dúvidas sobre planos, migração de dados ou se o NEXORA atende ao seu segmento — respondemos pessoalmente.</p>
        <ul className="mt-10 space-y-6">
          {[
            [MessagesSquare, "Comercial", "Demonstração guiada e ajuda para escolher o plano."],
            [LifeBuoy, "Clientes", "Usuários do NEXORA têm suporte dentro da plataforma."],
            [Clock, "Prazo de resposta", "Até 1 dia útil, de segunda a sexta."],
          ].map(([I, t, d]) => {
            const Ic = I as typeof Clock;
            return (
              <li key={t as string} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-surface-2"><Ic className="size-[18px]" /></span>
                <div>
                  <p className="text-[15px] font-semibold">{t as string}</p>
                  <p className="mt-0.5 text-[14px] text-muted">{d as string}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <ContactForm />
    </Container>
  );
}
