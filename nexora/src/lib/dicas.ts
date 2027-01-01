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
    slug: "controle-de-estoque-pequena-empresa",
    title: "Controle de estoque na pequena empresa: estoque mínimo, contagem e compras na hora certa",
    description:
      "Como organizar o controle de estoque da sua empresa: primeira contagem, registro de entradas e saídas, cálculo do estoque mínimo com exemplo e rotina de inventário.",
    date: "2026-12-30",
    topic: "Estoque",
    readMinutes: 5,
    body: [
      { type: "p", text: "Dois problemas costumam morar na mesma prateleira: falta o produto que o cliente veio buscar e sobra aquele que ninguém pede há meses. No primeiro caso, você perde a venda. No segundo, o dinheiro que pagaria o fornecedor está parado, juntando poeira. Controlar o estoque é saber o que você tem, quanto vale e quando comprar de novo, sem depender da memória de ninguém." },
      { type: "h2", text: "Comece por uma contagem bem feita" },
      { type: "p", text: "Todo controle parte de um número confiável. Escolha um horário sem movimento, separe a equipe em duplas (uma pessoa conta, a outra anota) e conte tudo de uma vez. Antes, resolva três pontos:" },
      { type: "ul", items: [
        "Um nome para cada item. “Camiseta preta M” e “Camisa pta M” viram dois produtos e nenhum dos dois saldos fica certo. Um código curto ajuda.",
        "Uma unidade de medida. Se compra em caixa e vende por unidade, controle por unidade e converta na entrada.",
        "Um lugar definido. Produto espalhado entre a loja, o depósito e o carro é produto contado errado.",
      ] },
      { type: "h2", text: "Registre tudo que entra e tudo que sai" },
      { type: "p", text: "Depois da contagem, o saldo só continua certo se cada movimento for anotado no momento em que acontece. Compra e venda quase todo mundo lembra. O que fura o controle são as outras saídas: produto quebrado, vencido, usado na própria loja, dado de brinde, levado para mostruário, além das trocas e devoluções. Anote sempre a quantidade, a data e o motivo. É o motivo que mostra, no fim do mês, se o problema é validade, manuseio ou falta de registro." },
      { type: "h2", text: "Como calcular o estoque mínimo" },
      { type: "p", text: "Estoque mínimo é a quantidade que avisa: está na hora de comprar. Ele precisa cobrir as vendas até a mercadoria nova chegar, com uma folga para imprevistos. Para cada produto importante:" },
      { type: "ol", items: [
        "Calcule a venda média por dia: total vendido no período dividido pelos dias em que a loja abriu.",
        "Veja o prazo de reposição: quantos dias de funcionamento passam entre fazer o pedido e ter o produto na prateleira.",
        "Defina a folga de segurança, em dias. Fornecedor que atrasa ou venda que oscila muito pedem folga maior.",
        "Aplique a conta: estoque mínimo = venda média por dia × (prazo de reposição + folga).",
      ] },
      { type: "p", text: "Exemplo: uma loja vendeu 104 unidades de um produto em 26 dias abertos, ou seja, 4 por dia. O fornecedor entrega em 7 dias e a loja quer 3 dias de folga. O estoque mínimo é 4 × (7 + 3) = 40 unidades. Quando o saldo chega a 40, é hora de fazer o pedido. Se tudo correr bem, a mercadoria chega quando ainda restam cerca de 12 unidades." },
      { type: "note", text: "As quantidades e os valores deste artigo são apenas exemplos para ilustrar as contas. Use os números reais da sua empresa." },
      { type: "p", text: "Refaça a conta quando a estação mudar, antes de datas fortes e sempre que trocar de fornecedor. Um mínimo calculado em março pode ser pouco para dezembro." },
      { type: "h2", text: "Nem todo produto merece a mesma atenção" },
      { type: "p", text: "Controlar centenas de itens com o mesmo rigor cansa e não dura. Uma saída conhecida é a curva ABC: liste os produtos pelo valor vendido, do maior para o menor, e divida em três grupos." },
      { type: "ul", items: [
        "A: os poucos itens que trazem a maior parte do faturamento. Mínimo calculado, contagem frequente, falta zero.",
        "B: os intermediários. Revisão mensal costuma bastar.",
        "C: muitos itens que vendem pouco. Compre em quantidade pequena e pergunte se todos precisam continuar à venda.",
      ] },
      { type: "h2", text: "Conte um pouco toda semana" },
      { type: "p", text: "Esperar o balanço de fim de ano é descobrir em dezembro um erro de fevereiro. Prefira contagens curtas: toda semana, conte de 10 a 20 itens, começando pelo grupo A, e compare com o saldo registrado." },
      { type: "p", text: "Achou diferença? Corrija o saldo e procure a causa. Se o controle diz 120 unidades e a prateleira tem 112, faltam 8. A um custo de R$ 15 cada, são R$ 120 perdidos. Se cada venda desse produto deixa R$ 10 depois de pagar o custo, é preciso vender 12 unidades só para repor o prejuízo." },
      { type: "h2", text: "O que fazer com o estoque parado" },
      { type: "p", text: "Uma vez por mês, liste o que não vendeu nada nos últimos 90 dias. Para cada item, escolha um caminho: mudar de lugar na loja, montar um kit com um produto que gira, negociar troca com o fornecedor ou fazer uma promoção com prazo para acabar. Vender com margem menor pode compensar quando o dinheiro volta para comprar o que o cliente procura. Só faça a conta antes, para saber até onde o desconto pode ir." },
      { type: "h2", text: "Erros que bagunçam o controle" },
      { type: "ul", items: [
        "Comprar só porque o fornecedor deu desconto, sem olhar o saldo e o ritmo de venda.",
        "Deixar para lançar as saídas “no fim do dia”. No fim do dia, metade foi esquecida.",
        "Acertar o saldo sem anotar o motivo. O número fica certo e a causa continua lá.",
        "Guardar o produto novo na frente do antigo. O que vence primeiro precisa sair primeiro.",
      ] },
      { type: "p", text: "Não precisa arrumar tudo de uma vez. Nesta semana, conte os 20 produtos que mais vendem, calcule o mínimo de cada um e passe a registrar as perdas. Quando isso virar hábito, inclua os demais." },
    ],
    nexora:
      "No NEXORA, você cadastra cada produto com custo, preço e estoque mínimo, e recebe um alerta no painel quando o saldo chega ao limite. O pedido de venda confirmado baixa o estoque sozinho, e perdas e devoluções são lançadas com o motivo. No inventário, você informa o que contou e o sistema ajusta as diferenças. O relatório de estoque mostra o saldo, o valor em estoque e os itens abaixo do mínimo. O cálculo do mínimo continua sendo seu; o acompanhamento fica com o sistema. Para ver com os seus produtos, faça o teste grátis.",
  },
  {
    slug: "como-calcular-preco-de-venda",
    title: "Como calcular o preço de venda: markup, margem e o erro que dá prejuízo",
    description:
      "Aprenda a calcular o preço de venda com custo, impostos, taxas, despesas fixas e lucro. Fórmula do markup, exemplo passo a passo e cuidados com desconto.",
    date: "2026-12-23",
    topic: "Preços",
    readMinutes: 5,
    body: [
      { type: "p", text: "“Comprei por 40, vendo por 60, ganho 20.” Essa conta parece certa, mas esquece o imposto, a taxa do cartão, a comissão, a embalagem, o aluguel e a energia. É assim que uma empresa vende bastante, trabalha muito e não vê sobrar dinheiro. Calcular o preço de venda é garantir que cada venda pague tudo isso e ainda deixe lucro." },
      { type: "h2", text: "O que precisa caber dentro do preço" },
      { type: "ul", items: [
        "Custo do produto: o que você pagou ao fornecedor, mais frete de compra e embalagem. Se você fabrica, some os insumos e a mão de obra direta.",
        "Despesas variáveis: tudo que só existe quando há venda, como impostos sobre a venda, taxa do cartão ou do marketplace e comissão. Costumam ser um percentual do preço.",
        "Despesas fixas: aluguel, salários, internet, contador, sistemas. Existem mesmo se você não vender nada.",
        "Lucro: o que sobra para a empresa crescer, guardar reserva e remunerar o investimento. O pró-labore do dono não é lucro; ele entra nas despesas fixas.",
      ] },
      { type: "h2", text: "Markup e margem não são a mesma coisa" },
      { type: "p", text: "Markup é o número pelo qual você multiplica o custo para chegar ao preço. Margem é o percentual do preço que sobra depois dos custos. Um produto que custa R$ 50 e é vendido por R$ 100 teve acréscimo de 100% sobre o custo, mas a margem bruta é de 50% sobre o preço. Quem confunde os dois acha que ganha o dobro do que realmente ganha." },
      { type: "h2", text: "Passo a passo do cálculo" },
      { type: "ol", items: [
        "Some o custo completo de uma unidade: compra, frete e embalagem.",
        "Some os percentuais das despesas variáveis. Confirme a alíquota de imposto com o seu contador e a taxa do cartão no contrato da maquininha.",
        "Descubra o peso das despesas fixas: divida o total do mês pelo faturamento médio mensal e multiplique por 100.",
        "Defina o percentual de lucro que você quer sobre o preço.",
        "Some os percentuais dos passos 2, 3 e 4 e divida o resultado por 100.",
        "Aplique a fórmula: preço = custo ÷ (1 − soma dos percentuais).",
      ] },
      { type: "h2", text: "Um exemplo com números" },
      { type: "p", text: "Uma loja compra um produto por R$ 40 e gasta R$ 2 com frete e embalagem: custo de R$ 42. As despesas variáveis somam 15% (6% de imposto, 4% de cartão e 5% de comissão). As despesas fixas são de R$ 8.000 por mês para um faturamento médio de R$ 40.000, ou seja, 20%. O lucro desejado é de 10%." },
      { type: "p", text: "A soma é 15% + 20% + 10% = 45%, ou 0,45. O preço fica em 42 ÷ (1 − 0,45) = 42 ÷ 0,55 = R$ 76,36. Conferindo: R$ 42,00 pagam o custo, R$ 11,45 as despesas variáveis, R$ 15,27 a parte das despesas fixas e R$ 7,64 são o lucro. O markup é 1 ÷ 0,55, cerca de 1,82: outro produto com os mesmos percentuais pode usar o mesmo multiplicador." },
      { type: "note", text: "Todos os valores e percentuais são apenas exemplos para ilustrar a conta. Use os números reais da sua empresa e confirme os impostos com o seu contador." },
      { type: "h2", text: "O erro que dá prejuízo" },
      { type: "p", text: "O erro mais comum é somar os 45% em cima do custo: 42 + 45% = R$ 60,90. Parece a mesma coisa, mas imposto, taxa e comissão incidem sobre o preço, não sobre o custo. Nesse preço, as despesas variáveis levam cerca de R$ 9,14 e o produto leva R$ 42. Sobram R$ 9,76, que não cobrem nem os 20% das despesas fixas (R$ 12,18). A venda acontece, o cliente sai feliz e a loja perde dinheiro." },
      { type: "h2", text: "Cuidado com o desconto" },
      { type: "p", text: "No exemplo, um desconto de 10% baixa o preço de R$ 76,36 para R$ 68,72. O custo não muda, as despesas fixas também não, e as variáveis caem só um pouco, para R$ 10,31. O lucro sai de R$ 7,64 para R$ 1,14. Um desconto de 10% no preço levou cerca de 85% do lucro daquela venda." },
      { type: "p", text: "Isso não quer dizer que desconto é proibido. Quer dizer que ele precisa de limite: calcule antes o menor preço aceitável de cada produto e combine esse piso com a equipe." },
      { type: "h2", text: "E se o mercado não aceitar o preço?" },
      { type: "p", text: "A fórmula mostra o preço de que você precisa; o cliente e a concorrência mostram o preço possível. Se os dois não batem, há alguns caminhos:" },
      { type: "ul", items: [
        "Negociar o custo: outro fornecedor, compra em maior quantidade ou frete melhor.",
        "Reduzir taxas: rever o contrato da maquininha ou incentivar o PIX.",
        "Aceitar lucro menor em um item que atrai clientes e compensar em outros com margem maior.",
        "Entregar mais valor: kit, garantia, atendimento ou prazo que justifique o preço.",
        "Parar de vender o que só dá trabalho. Às vezes é a melhor decisão.",
      ] },
      { type: "h2", text: "Quando revisar os preços" },
      { type: "p", text: "Refaça a conta sempre que o fornecedor reajustar, quando mudar imposto, taxa ou aluguel e, no mínimo, a cada três meses. Comece pelos dez produtos que mais vendem: é neles que um erro de poucos reais, repetido em cada venda, pesa mais no fim do mês." },
    ],
    nexora:
      "O preço quem decide é você, mas o NEXORA ajuda a ter os números à mão. O cadastro de produtos guarda custo e preço de venda lado a lado e, com o módulo Compras, o custo é atualizado quando você recebe um pedido do fornecedor. Os relatórios mostram os produtos mais vendidos com a margem bruta de cada um, e o DRE gerencial organiza receitas, custos e despesas para você saber quanto as fixas pesam. Para testar com os produtos da sua empresa, faça o teste grátis.",
  },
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
