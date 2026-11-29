import Link from "next/link";
import { ArrowRight, BadgePercent, CalendarClock, Gift, Handshake, Link2, ShieldCheck } from "lucide-react";
import { Container, PageIntro } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { REFERRAL_RULES } from "@/lib/referral";

export const metadata = {
  title: "Programa de parceiros e indicação",
  description: `Contadores e consultores ganham ${REFERRAL_RULES.partnerCommissionPct}% recorrente. Clientes que indicam ganham 1 mês grátis.`,
};

const R = REFERRAL_RULES;

export default function PartnersPage() {
  return (
    <>
      <PageIntro eyebrow="Parceiros" title={<>Indique o NEXORA. <span className="font-serif-accent italic text-primary">Ganhe todo mês.</span></>}
        description={`Para contadores, consultores e agências: ${R.partnerCommissionPct}% de comissão recorrente sobre cada pagamento dos clientes que você trouxer.`}>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" className="btn-shine"><Link href="/parceiro">Quero ser parceiro <ArrowRight /></Link></Button>
          <Button asChild size="lg" variant="outline"><a href="#regras">Ver as regras</a></Button>
        </div>
      </PageIntro>

      <Container className="py-16 sm:py-24">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [Handshake, "1. Cadastre-se", "Crie sua conta e preencha o cadastro com CPF/CNPJ e chave PIX. A aprovação é na hora e seu link aparece em seguida."],
            [Link2, "2. Compartilhe seu link", `Cada empresa que criar conta pelo seu link ganha ${R.referredExtraDays} dias a mais de teste grátis.`],
            [BadgePercent, `3. Receba ${R.partnerCommissionPct}% todo mês`, "A cada pagamento confirmado do cliente indicado, a comissão entra no seu painel e cai no seu PIX no dia 10."],
          ].map(([I, t, d]) => {
            const Ic = I as typeof Gift;
            return (
              <div key={t as string} className="rounded-2xl border border-border bg-background p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary-ink"><Ic className="size-5" /></span>
                <p className="mt-5 text-[17px] font-semibold">{t as string}</p>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{d as string}</p>
              </div>
            );
          })}
        </div>

        <div className="site-sky-flat mt-6 grid gap-6 rounded-2xl p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
          <span className="grid size-12 place-items-center rounded-xl bg-background text-primary"><Gift className="size-6" /></span>
          <div>
            <p className="text-[18px] font-semibold">Já é cliente? Indique e ganhe {R.customerRewardMonths} mês grátis.</p>
            <p className="mt-1 text-[14.5px] text-muted">Seu link está em Configurações → Indique e ganhe. Quando a empresa indicada fizer o primeiro pagamento, seu próximo vencimento é adiado em 1 mês.</p>
          </div>
        </div>

        <div id="regras" className="mx-auto mt-20 max-w-3xl scroll-mt-24">
          <h2 className="font-display text-[30px] font-bold tracking-[-0.03em]">Regras do programa</h2>
          <ul className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted">
            {[
              [BadgePercent, <>Comissão de <strong className="text-foreground">{R.partnerCommissionPct}% sobre o valor de cada pagamento confirmado</strong> das empresas que criaram conta pelo seu link, enquanto a assinatura estiver ativa. Cupons e descontos reduzem a base de cálculo.</>],
              [CalendarClock, <>Cada comissão é paga <strong className="text-foreground">automaticamente via PIX no dia 10</strong>, depois de 30 dias do pagamento do cliente (prazo para estornos), na chave informada no cadastro. Por segurança, chave PIX nova ou trocada só recebe repasses 7 dias depois. Cobranças estornadas, contestadas ou devolvidas no prazo de arrependimento cancelam a comissão correspondente.</>],
              [Link2, <>A indicação vale para empresas <strong className="text-foreground">novas</strong>, criadas pelo seu link (o código fica guardado por 30 dias no navegador). Não vale para a sua própria empresa, empresas das quais você é membro nem empresas que já eram clientes.</>],
              [ShieldCheck, <>É proibido spam, anúncios usando a marca NEXORA como palavra-chave, promessas que o sistema não cumpre ou envio de mensagens em massa. O descumprimento encerra a parceria e cancela comissões pendentes.</>],
              [Handshake, <>A parceria não cria vínculo de emprego, sociedade ou representação. O parceiro é responsável pelos próprios tributos. As regras podem mudar com aviso prévio de 30 dias, preservadas as comissões já geradas.</>],
            ].map(([I, t], i) => {
              const Ic = I as typeof Gift;
              return <li key={i} className="flex gap-3"><Ic className="mt-1 size-[18px] shrink-0 text-primary" /><span>{t as React.ReactNode}</span></li>;
            })}
          </ul>
          <Button asChild size="lg" className="mt-10"><Link href="/parceiro">Fazer meu cadastro <ArrowRight /></Link></Button>
        </div>
      </Container>
    </>
  );
}
