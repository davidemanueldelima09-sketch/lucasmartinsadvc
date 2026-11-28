import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container, Eyebrow, PageIntro } from "@/components/site/section";
import { cn } from "@/lib/utils/cn";

export const metadata = { title: "Funcionalidades", description: "Todos os módulos do NEXORA: CRM, vendas, financeiro, estoque, compras, produção, serviços, pessoas, marketing, relatórios e IA." };

const GROUPS = [
  {
    id: "crm", area: "Comercial", title: "CRM e funil de vendas",
    text: "Toda a relação com o cliente em um só lugar — do primeiro contato ao pós-venda.",
    items: ["Clientes pessoa física e jurídica com validação de CPF/CNPJ", "Contatos por cliente e fornecedor", "Histórico de ligações, reuniões, e-mails e WhatsApp", "Funil com etapas, probabilidade e valor previsto", "Leads vinculados a campanhas de marketing"],
  },
  {
    id: "vendas", area: "Comercial", title: "Vendas, orçamentos e contratos",
    text: "Propostas que viram pedidos sem redigitar nada, com reflexo imediato no estoque e no financeiro.",
    items: ["Catálogo de produtos e serviços com custo e preço", "Orçamentos com validade, desconto e conversão em pedido", "Pedidos com numeração sequencial por empresa", "Confirmação baixa estoque e gera conta a receber", "Cancelamento estorna estoque e recebíveis", "Contratos recorrentes com dia de cobrança"],
  },
  {
    id: "financeiro", area: "Operação", title: "Financeiro",
    text: "Clareza de caixa no dia a dia e visão gerencial no fim do mês.",
    items: ["Contas a pagar e a receber com liquidação", "Contas bancárias, caixa, cartões e carteiras", "Categorias ligadas ao DRE gerencial", "Centros de custo", "Fluxo de caixa mensal e inadimplência", "Exportação em PDF e planilha"],
  },
  {
    id: "estoque", area: "Operação", title: "Estoque e compras",
    text: "Saldo confiável por depósito e reposição organizada com fornecedores.",
    items: ["Múltiplos depósitos e transferências", "Entradas, saídas, perdas e devoluções", "Inventário com ajuste automático de saldo", "Alertas de estoque mínimo", "Pedidos de compra com aprovação e recebimento", "Custo atualizado a cada compra"],
  },
  {
    id: "producao", area: "Operação", title: "Produção",
    text: "Para quem fabrica: saiba quanto custa cada unidade produzida.",
    items: ["Fichas técnicas por produto acabado", "Ordens de produção com prazo e depósito", "Consumo automático de matéria-prima", "Custo real calculado na conclusão", "Bloqueio quando falta insumo"],
  },
  {
    id: "servicos", area: "Operação", title: "Serviços e agenda",
    text: "Atendimentos técnicos e agendamentos sem conflito de horário.",
    items: ["Ordens de serviço do agendamento à entrega", "Técnicos e profissionais vinculados", "Agenda por cliente, serviço e profissional", "Status de comparecimento"],
  },
  {
    id: "pessoas", area: "Equipe", title: "Pessoas, tarefas e metas",
    text: "A equipe organizada, com responsáveis e prazos claros.",
    items: ["Colaboradores e departamentos", "Tarefas com prioridade, prazo e cliente relacionado", "Metas por período e responsável", "Convites com papéis e permissões"],
  },
  {
    id: "relatorios", area: "Gestão", title: "Relatórios",
    text: "Números prontos para decisão, sem montar planilha.",
    items: ["Vendas por período, cliente e produto", "Margem por produto", "DRE gerencial", "Posição de estoque", "Exportação em PDF e XLSX"],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageIntro
        eyebrow="Funcionalidades"
        title={<>Tudo o que a operação precisa, <span className="text-muted">conectado.</span></>}
        description="Ative só o que faz sentido para o seu negócio. Os módulos compartilham os mesmos clientes, produtos e lançamentos — cada informação é digitada uma única vez."
      >
        <nav className="mt-10 flex flex-wrap gap-2" aria-label="Módulos">
          {[...GROUPS.map((g) => [g.id, g.title.split(" ")[0]]), ["ia", "NEXORA AI"]].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="rounded-full border border-border px-3.5 py-1.5 text-[13px] text-muted hover:border-border-strong hover:text-foreground">{label}</a>
          ))}
        </nav>
      </PageIntro>

      <Container className="divide-y divide-border">
        {GROUPS.map((g) => (
          <section key={g.id} id={g.id} className="grid scroll-mt-20 gap-8 py-16 md:grid-cols-[1fr_1.3fr] md:gap-16">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-subtle">{g.area}</p>
              <h2 className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.03em]">{g.title}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{g.text}</p>
            </div>
            <ul className="grid gap-px self-start overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 sm:[&>li:last-child:nth-child(odd)]:col-span-2">
              {g.items.map((i) => (
                <li key={i} className="flex items-start gap-2.5 bg-background px-4 py-3.5 text-[14px]">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  {i}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Container>

      <section id="ia" className="scroll-mt-16 bg-[#0b0b0d] py-20 text-white">
        <Container className="grid gap-10 md:grid-cols-[1fr_1.3fr] md:gap-16">
          <div>
            <Eyebrow tone="purple" className="!text-[#b77cf5]">Inteligência artificial</Eyebrow>
            <h2 className="mt-4 text-[30px] font-semibold leading-tight tracking-[-0.03em]">NEXORA AI</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/60">Um assistente que responde perguntas sobre a sua empresa usando apenas consultas pré-aprovadas.</p>
          </div>
          <ul className="grid gap-px self-start overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 sm:[&>li:last-child:nth-child(odd)]:col-span-2">
            {["Respostas com os dados reais da empresa", "Ferramentas de consulta controladas — sem SQL livre", "Nunca acessa outra organização", "Não exclui registros nem faz pagamentos", "Histórico de conversas por usuário", "Limite mensal por plano e registro de consumo"].map((i) => (
              <li key={i} className={cn("flex items-start gap-2.5 bg-[#0b0b0d] px-4 py-3.5 text-[14px] text-white/80")}>
                <Check className="mt-0.5 size-4 shrink-0 text-[#b77cf5]" />{i}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <Container className="flex flex-col items-start justify-between gap-6 py-16 sm:flex-row sm:items-center">
        <p className="text-[22px] font-semibold tracking-[-0.02em]">Veja na prática com os seus próprios dados.</p>
        <Button asChild size="lg"><Link href="/cadastro">Começar grátis <ArrowRight /></Link></Button>
      </Container>
    </>
  );
}
