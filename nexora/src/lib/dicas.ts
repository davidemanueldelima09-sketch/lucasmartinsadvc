/**
 * Artigos da seção pública "Dicas de gestão" (/dicas).
 * Regras: pt-BR, prático, sem dados inventados (valores são sempre exemplos),
 * e o parágrafo sobre o NEXORA só afirma o que o sistema faz.
 * Novo artigo = novo item no início de DICAS (o mais recente primeiro).
 */
export type DicaBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "note"; text: string };

export type Dica = {
  slug: string;
  title: string;
  description: string;
  /** Data de publicação (AAAA-MM-DD). */
  date: string;
  topic: string;
  readMinutes: number;
  body: DicaBlock[];
  /** Parágrafo final: como o NEXORA ajuda (só o que o sistema faz). */
  nexora: string;
};

export const DICAS: Dica[] = [
  {
    slug: "fluxo-de-caixa-pequena-empresa",
    title: "Fluxo de caixa na pequena empresa: como montar e usar toda semana",
    description:
      "Passo a passo para montar o fluxo de caixa da sua empresa, prever meses apertados e decidir com antecedência — com exemplo simples e uma rotina de 15 minutos por semana.",
    date: "2026-12-16",
    topic: "Financeiro",
    readMinutes: 5,
    body: [
      { type: "p", text: "Muita empresa pequena fecha o mês com lucro no papel e, mesmo assim, fica sem dinheiro para pagar o fornecedor no dia 10. Isso acontece porque lucro e caixa são coisas diferentes: a venda feita hoje no cartão parcelado ou no boleto para 30 dias só vira dinheiro na conta lá na frente, enquanto o aluguel, a folha e as compras vencem em datas fixas. O fluxo de caixa é a ferramenta que mostra essa diferença antes que ela vire problema." },
      { type: "h2", text: "O que é fluxo de caixa, sem complicação" },
      { type: "p", text: "Fluxo de caixa é a lista, em ordem de data, de todo dinheiro que entra e sai da empresa. Ele responde a uma pergunta simples: em cada dia (ou semana) dos próximos meses, quanto vou ter disponível? Não importa se a venda já foi feita ou se a nota já foi emitida — importa quando o dinheiro de fato cai ou sai da conta." },
      { type: "p", text: "Por isso ele tem duas partes: o realizado (o que já entrou e saiu, conferido com o extrato do banco) e o previsto (o que você espera receber e pagar). A parte prevista é a que permite se antecipar." },
      { type: "h2", text: "Passo a passo para montar o seu" },
      { type: "ol", items: [
        "Separe as contas da empresa das suas contas pessoais. Se o mesmo dinheiro paga o mercado de casa e o fornecedor, nenhum controle fica confiável.",
        "Anote o saldo inicial: quanto existe hoje somando conta bancária, caixa físico e carteiras digitais da empresa.",
        "Liste as entradas previstas com a data em que o dinheiro cai: vendas a prazo, parcelas de cartão, boletos, contratos mensais.",
        "Liste as saídas previstas com a data de vencimento: fornecedores, aluguel, salários, impostos, contas de consumo, parcelas de empréstimo.",
        "Agrupe por categorias (vendas, compras, pessoal, impostos, despesas fixas). Assim você enxerga para onde o dinheiro vai.",
        "Calcule o saldo acumulado: saldo inicial + entradas − saídas, período a período. Onde o saldo ficar negativo, há um alerta.",
      ] },
      { type: "h2", text: "Um exemplo simples" },
      { type: "p", text: "Imagine uma loja que começa a semana com R$ 8.000 na conta. Na semana, prevê receber R$ 5.000 de vendas no cartão e R$ 2.000 de boletos, e precisa pagar R$ 6.000 a um fornecedor e R$ 4.500 de aluguel e contas. O saldo previsto no fim da semana é 8.000 + 7.000 − 10.500 = R$ 4.500. Na semana seguinte vem a folha de pagamento de R$ 6.000 e as entradas previstas são de R$ 3.000: o saldo cai para R$ 1.500 negativos." },
      { type: "note", text: "Os valores acima são apenas um exemplo para ilustrar a conta; use os números reais da sua empresa." },
      { type: "p", text: "Sem o fluxo de caixa, essa loja descobriria o buraco no dia da folha. Com ele, descobre com uma semana de antecedência e tem tempo de agir: negociar o prazo com o fornecedor, cobrar um cliente atrasado ou segurar uma compra que pode esperar." },
      { type: "h2", text: "A rotina de 15 minutos por semana" },
      { type: "p", text: "O fluxo de caixa só funciona se for atualizado. Escolha um dia fixo (segunda de manhã costuma funcionar bem) e faça sempre o mesmo roteiro:" },
      { type: "ul", items: [
        "Confira o que entrou e saiu na semana anterior com o extrato do banco e marque como realizado.",
        "Lance as novas vendas a prazo e as novas contas a pagar que surgiram.",
        "Veja quem está atrasado nos pagamentos e faça a cobrança no mesmo dia.",
        "Olhe o saldo previsto das próximas quatro a oito semanas e procure semanas no vermelho.",
        "Se aparecer um período negativo, decida agora o que fazer — não espere a data chegar.",
      ] },
      { type: "h2", text: "Erros que mais atrapalham" },
      { type: "ul", items: [
        "Lançar a venda na data da venda, e não na data em que o dinheiro cai. Cartão parcelado e boleto mudam tudo.",
        "Esquecer despesas que não vencem todo mês: impostos trimestrais, 13º salário, férias, manutenção, renovação de licenças.",
        "Não separar uma reserva. Uma meta comum é ir guardando o equivalente a alguns meses de despesas fixas, aos poucos.",
        "Tirar dinheiro do caixa sem registrar. Defina uma retirada (pró-labore) para o dono e lance como saída.",
        "Atualizar só quando aperta. O valor do fluxo de caixa está justamente em avisar antes.",
      ] },
      { type: "h2", text: "Como usar o fluxo de caixa para decidir" },
      { type: "p", text: "Com o fluxo atualizado, decisões que antes eram no escuro ficam mais seguras. Dá para saber se é uma boa hora para comprar um estoque maior com desconto, se cabe contratar alguém, se vale oferecer desconto para quem paga à vista ou se é melhor pedir mais prazo ao fornecedor. Também fica claro quanto da inadimplência está pesando: um cliente que atrasa R$ 2.000 pode ser exatamente a diferença entre uma semana tranquila e uma semana no vermelho." },
      { type: "p", text: "Comece simples. Uma planilha com data, descrição, categoria, entrada e saída já resolve muito. O importante é o hábito: lançar tudo, conferir com o banco e olhar para frente toda semana." },
    ],
    nexora:
      "No NEXORA, o módulo Financeiro reúne contas a pagar e a receber, contas bancárias, caixa, cartões e carteiras, com categorias ligadas ao DRE gerencial. Quando um pedido de venda é confirmado, a conta a receber é gerada automaticamente, e o relatório de fluxo de caixa mensal e de inadimplência fica pronto para consulta e exportação em PDF ou planilha — sem montar fórmula. Se quiser experimentar essa rotina com os números da sua empresa, faça o teste grátis.",
  },
];

export function getDica(slug: string) {
  return DICAS.find((d) => d.slug === slug);
}

export function formatDicaDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return `${d} de ${months[m - 1]} de ${y}`;
}
