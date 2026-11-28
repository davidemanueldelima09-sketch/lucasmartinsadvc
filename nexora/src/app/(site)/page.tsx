import Link from "next/link";
import { ArrowRight, Boxes, Check, FileLock2, History, Layers3, Lock, ShieldCheck, ShoppingBag, Users, Wallet, Factory, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/site/section";
import { ProductPreview } from "@/components/site/product-preview";
import { AiPreview } from "@/components/site/ai-preview";
import { Icon } from "@/components/app/icon";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: { absolute: "NEXORA — Gestão inteligente para pequenas e médias empresas" },
  description: "CRM, vendas, financeiro, estoque, compras, produção e IA em uma plataforma que se adapta ao segmento da sua empresa.",
};

const MODULES = [
  { icon: Users, title: "CRM e funil", text: "Clientes, contatos, histórico de interações e oportunidades por etapa, com valor e previsão de fechamento." },
  { icon: ShoppingBag, title: "Vendas", text: "Orçamento vira pedido em um clique. Ao confirmar, o estoque baixa e a conta a receber é criada." },
  { icon: Wallet, title: "Financeiro", text: "Contas a pagar e receber, fluxo de caixa, centros de custo e DRE gerencial por período." },
  { icon: Boxes, title: "Estoque", text: "Saldo por depósito, transferências, inventário com ajuste automático e alerta de estoque mínimo." },
  { icon: Factory, title: "Produção", text: "Fichas técnicas e ordens de produção que consomem matéria-prima e calculam o custo real." },
  { icon: Wrench, title: "Serviços", text: "Ordens de serviço, técnicos e agenda de atendimentos do agendamento à entrega." },
];

const STEPS = [
  { n: "01", title: "Conte qual é o seu negócio", text: "Comércio, clínica, oficina, indústria, restaurante, construtora… São 11 segmentos com configurações próprias." },
  { n: "02", title: "Revise os módulos recomendados", text: "Os essenciais do segmento já vêm marcados. Os demais você ativa só se quiser — nada muda sem sua confirmação." },
  { n: "03", title: "Opere com a equipe toda", text: "Convide usuários com papéis e permissões. Cada empresa tem seu ambiente e seu próprio endereço de acesso." },
];

const SECURITY = [
  { icon: Lock, title: "Isolamento por empresa", text: "Cada linha do banco pertence a uma empresa e é protegida por políticas de acesso no próprio PostgreSQL." },
  { icon: ShieldCheck, title: "Papéis e permissões", text: "Proprietário, administrador, gestor, colaborador e leitura — com permissões por área." },
  { icon: History, title: "Trilha de auditoria", text: "Toda criação, alteração e exclusão fica registrada com autor, data e o que mudou." },
  { icon: FileLock2, title: "LGPD", text: "Dados tratados para a finalidade contratada, com retenção configurável e exportação sob solicitação." },
];

export default async function Home() {
  const supabase = await createClient();
  const { data: segments } = await supabase.from("segments").select("code, name, icon").order("sort_order");

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#0b0b0d] text-white">
        <div className="grid-bg absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-[420px] w-[900px] max-w-[140vw] -translate-x-1/2 rounded-[50%] bg-[#ff168d] opacity-[0.13] blur-[110px]" />
        <Container className="relative pb-20 pt-16 sm:pt-24">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] py-1 pl-1.5 pr-3 text-[12.5px] text-white/70">
              <span className="rounded-full bg-[#ffe500] px-2 py-0.5 text-[11px] font-semibold text-[#0b0b0d]">Novo</span>
              NEXORA AI responde com os números da sua empresa
            </p>
            <h1 className="mt-7 text-[42px] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[68px]">
              Toda a gestão da empresa.
              <br />
              <span className="text-white/45">Um único sistema.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-white/65 sm:text-[18px]">
              CRM, vendas, financeiro, estoque, compras, produção e serviços conectados entre si — configurados para o segmento do seu negócio.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg"><Link href="/cadastro">Começar grátis por 14 dias <ArrowRight /></Link></Button>
              <Button asChild size="lg" className="border border-white/15 bg-white/[0.04] text-white hover:bg-white/10"><Link href="/funcionalidades">Ver funcionalidades</Link></Button>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-white/55">
              {["Sem cartão de crédito", "Plano Pro completo na avaliação", "Cancele quando quiser"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check className="size-3.5 text-[#ff168d]" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="relative mt-14 sm:mt-20">
            <ProductPreview />
          </div>
        </Container>
      </section>

      {/* CONEXÃO */}
      <section className="border-b border-border">
        <Container className="grid gap-px overflow-hidden py-0 sm:grid-cols-3">
          {[
            ["Pedido confirmado", "baixa o estoque e gera a conta a receber"],
            ["Compra recebida", "dá entrada no depósito e atualiza o custo"],
            ["Produção concluída", "consome insumos e calcula o custo real"],
          ].map(([a, b]) => (
            <div key={a} className="border-border py-8 sm:border-r sm:px-8 sm:first:pl-0 sm:last:border-r-0">
              <p className="text-[15px] font-semibold tracking-[-0.01em]">{a}</p>
              <p className="mt-1 text-[14px] text-muted">{b}</p>
            </div>
          ))}
        </Container>
      </section>

      {/* MÓDULOS */}
      <section className="py-20 sm:py-28">
        <Container>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow>Módulos</Eyebrow>
              <h2 className="mt-4 max-w-2xl text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[44px]">
                Os dados de uma área alimentam a outra. Sem planilha no meio.
              </h2>
            </div>
            <Button asChild variant="outline"><Link href="/funcionalidades">Todos os módulos <ArrowRight /></Link></Button>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map(({ icon: I, title, text }) => (
              <div key={title} className="bg-background p-7">
                <span className="grid size-10 place-items-center rounded-lg border border-border bg-surface-2"><I className="size-[18px]" /></span>
                <h3 className="mt-5 text-[16px] font-semibold tracking-[-0.01em]">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* COMO FUNCIONA */}
      <section className="border-y border-border bg-surface-2 py-20 sm:py-28">
        <Container>
          <Eyebrow>Como funciona</Eyebrow>
          <h2 className="mt-4 max-w-2xl text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[44px]">Pronto para operar em minutos, do jeito do seu segmento.</h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s) => (
              <li key={s.n} className="border-t border-foreground pt-5">
                <span className="font-mono text-[13px] text-primary-ink">{s.n}</span>
                <h3 className="mt-3 text-[18px] font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* IA */}
      <section className="bg-[#0b0b0d] py-20 text-white sm:py-28">
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow tone="purple" className="!text-[#b77cf5]">NEXORA AI</Eyebrow>
            <h2 className="mt-4 text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[44px]">Pergunte em português. A resposta vem dos seus números.</h2>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-white/60">
              O assistente consulta vendas, financeiro e estoque da sua empresa por ferramentas autorizadas — nunca executa SQL livre, nunca vê dados de outra empresa e não exclui nem paga nada sem você.
            </p>
            <ul className="mt-8 space-y-3 text-[14.5px] text-white/75">
              {["Faturamento, despesas e resultado por período", "Clientes inadimplentes e pedidos atrasados", "Produtos mais vendidos e itens para repor", "Limite de uso por plano e registro de consumo"].map((t) => (
                <li key={t} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[#b77cf5]" />{t}</li>
              ))}
            </ul>
          </div>
          <AiPreview />
        </Container>
      </section>

      {/* SEGMENTOS */}
      <section className="py-20 sm:py-28">
        <Container>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow>Segmentos</Eyebrow>
              <h2 className="mt-4 max-w-2xl text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[44px]">Uma plataforma. Todos os negócios.</h2>
            </div>
            <Button asChild variant="outline"><Link href="/segmentos">Ver recomendações por segmento <ArrowRight /></Link></Button>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {(segments ?? []).map((s) => (
              <li key={s.code}>
                <Link href={`/segmentos#${s.code}`} className="flex h-full items-center gap-3 rounded-lg border border-border px-4 py-3.5 text-[14px] font-medium transition-colors hover:border-border-strong hover:bg-surface-2">
                  <Icon name={s.icon} className="size-[18px] shrink-0 text-muted" />
                  <span>{s.name}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/contato" className="flex h-full items-center gap-3 rounded-lg border border-dashed border-border-strong px-4 py-3.5 text-[14px] text-muted hover:text-foreground">
                <Layers3 className="size-[18px] shrink-0" /> Outro segmento? Fale conosco
              </Link>
            </li>
          </ul>
        </Container>
      </section>

      {/* SEGURANÇA */}
      <section className="border-t border-border bg-surface-2 py-20 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <Eyebrow>Segurança</Eyebrow>
            <h2 className="mt-4 text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[40px]">Seus dados não se misturam com os de ninguém.</h2>
            <p className="mt-5 text-[15.5px] leading-relaxed text-muted">Milhares de empresas na mesma infraestrutura, cada uma em seu espaço isolado. A proteção está no banco de dados, não só na tela.</p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
            {SECURITY.map(({ icon: I, title, text }) => (
              <div key={title} className="bg-background p-6">
                <I className="size-5 text-primary-ink" />
                <h3 className="mt-4 text-[15px] font-semibold">{title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* CTA */}
      <section className="bg-[#0b0b0d] text-white">
        <Container className="flex flex-col items-start justify-between gap-8 py-16 sm:py-20 md:flex-row md:items-center">
          <div>
            <h2 className="text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[40px]">Teste o NEXORA completo por 14 dias.</h2>
            <p className="mt-3 text-[15.5px] text-white/60">Sem cartão. Seus dados continuam seus se decidir não seguir.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg"><Link href="/cadastro">Criar conta grátis <ArrowRight /></Link></Button>
            <Button asChild size="lg" className="border border-white/15 bg-transparent text-white hover:bg-white/10"><Link href="/planos">Ver planos</Link></Button>
          </div>
        </Container>
      </section>
    </>
  );
}
