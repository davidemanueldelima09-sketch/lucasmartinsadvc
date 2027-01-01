/**
 * Nichos de negócio — a camada que adapta o NEXORA a cada tipo de empresa.
 *
 * Cada nicho pertence a um segmento (tabela `segments`, que define os módulos recomendados)
 * e acrescenta: vocabulário (ex.: "Pacientes" no lugar de "Clientes"), atalhos e foco do painel,
 * primeiros passos e o texto da página pública /segmentos/<slug>.
 *
 * Regra: só descrever o que o sistema realmente faz hoje. Recursos ainda não construídos
 * (prontuário, comanda, PDV, nota fiscal…) NÃO aparecem aqui.
 */

export type NicheGroup = "saude" | "beleza" | "alimentacao" | "comercio" | "servicos" | "industria" | "educacao";

export const NICHE_GROUPS: Record<NicheGroup, string> = {
  saude: "Saúde",
  beleza: "Beleza e bem-estar",
  alimentacao: "Alimentação",
  comercio: "Comércio",
  servicos: "Serviços",
  industria: "Indústria e construção",
  educacao: "Educação, eventos e transporte",
};

/** Termos que mudam conforme o nicho. */
export type Vocab = {
  customer: string; // singular: "Paciente"
  customers: string; // plural: "Pacientes"
  order: string; // "Pedido", "Venda", "Orçamento aprovado"
  orders: string;
  appointment?: string; // "Consulta", "Horário", "Aula"
  appointments?: string;
};

/** Painel: o que aparece primeiro para este nicho. */
export type Focus = "agenda" | "sales" | "stock" | "services" | "production" | "finance";

export type QuickAction = { label: string; href: string; module: string; perm: string };

/** Passo do checklist; com `module`, só aparece quando a empresa tem esse módulo (ex.: ficha técnica → Produção, fornecedores → Compras, equipe → Pessoas, agenda → Serviços). */
export type Step = string | { text: string; module: string };
export const stepText = (s: Step) => (typeof s === "string" ? s : s.text);

export type Niche = {
  slug: string;
  name: string; // como aparece na lista ("Dentistas")
  business: string; // como chamamos a empresa ("consultório odontológico")
  group: NicheGroup;
  segment: string; // código em `segments`
  icon: string; // nome aceito por <Icon>
  tagline: string; // uma frase para o site
  pains: string[]; // dores reais do nicho
  how: { title: string; text: string; module?: string }[]; // como o NEXORA resolve (só o que existe); `module` = depende dele
  vocab: Vocab;
  focus: Focus[]; // ordem de destaque no painel
  actions: QuickAction[]; // atalhos do painel
  firstSteps: Step[]; // checklist de começo
  plan: "start" | "pro" | "business"; // plano sugerido
};

const A = {
  customer: (label: string): QuickAction => ({ label, href: "/app/crm/clientes/novo", module: "crm", perm: "crm.write" }),
  order: (label: string): QuickAction => ({ label, href: "/app/vendas/pedidos/novo", module: "sales", perm: "sales.write" }),
  quote: (label: string): QuickAction => ({ label, href: "/app/vendas/orcamentos/novo", module: "sales", perm: "sales.write" }),
  appointment: (label: string): QuickAction => ({ label, href: "/app/servicos/agenda/novo", module: "services", perm: "services.write" }),
  serviceOrder: (label: string): QuickAction => ({ label, href: "/app/servicos/ordens/novo", module: "services", perm: "services.write" }),
  product: (label: string): QuickAction => ({ label, href: "/app/vendas/produtos/novo", module: "sales", perm: "catalog.write" }),
  stockMove: (label: string): QuickAction => ({ label, href: "/app/estoque/movimentacoes/novo", module: "inventory", perm: "inventory.write" }),
  purchase: (label: string): QuickAction => ({ label, href: "/app/compras/pedidos/novo", module: "purchasing", perm: "purchasing.write" }),
  production: (label: string): QuickAction => ({ label, href: "/app/producao/ordens/novo", module: "production", perm: "production.write" }),
  expense: (label: string): QuickAction => ({ label, href: "/app/financeiro/lancamentos/novo", module: "finance", perm: "finance.write" }),
  contract: (label: string): QuickAction => ({ label, href: "/app/vendas/contratos/novo", module: "sales", perm: "sales.write" }),
};

const PATIENT: Vocab = { customer: "Paciente", customers: "Pacientes", order: "Atendimento", orders: "Atendimentos", appointment: "Consulta", appointments: "Consultas" };
const CLIENT_SERVICE: Vocab = { customer: "Cliente", customers: "Clientes", order: "Venda", orders: "Vendas", appointment: "Horário", appointments: "Horários" };
const SHOP: Vocab = { customer: "Cliente", customers: "Clientes", order: "Venda", orders: "Vendas" };
const B2B: Vocab = { customer: "Cliente", customers: "Clientes", order: "Pedido", orders: "Pedidos" };

const HEALTH_HOW = (who: string, what: string): Niche["how"] => [
  { title: "Agenda por profissional", text: `Marque ${what} por profissional e por serviço, com horário de início e fim, e veja o dia de cada um.`, module: "services" },
  { title: `Ficha de cada ${who}`, text: `Dados de contato, histórico de contatos e observações, pedidos e tudo o que já foi cobrado num lugar só.` },
  { title: "Recebimentos sob controle", text: "Lance o valor de cada atendimento no financeiro e veja quem pagou, quem está em atraso e o caixa do mês." },
  { title: "Equipe com acesso certo", text: "Recepção, profissionais e financeiro entram com o próprio login e veem só o que o papel deles permite." },
];

export const NICHES: Niche[] = [
  // ——— Saúde ———
  {
    slug: "dentistas", name: "Dentistas", business: "consultório odontológico", group: "saude", segment: "clinic", icon: "stethoscope",
    tagline: "Agenda dos dentistas, ficha dos pacientes, orçamentos de tratamento e o caixa do consultório no mesmo lugar.",
    pains: ["Agenda no papel ou no WhatsApp, com horários esquecidos", "Orçamento de tratamento aprovado que ninguém acompanha", "Não saber quanto o consultório faturou no mês"],
    how: [
      ...HEALTH_HOW("paciente", "consultas").slice(0, 2),
      { title: "Orçamento de tratamento", text: "Monte o orçamento com cada procedimento e valor. Aprovado, vira pedido e entra no financeiro como conta a receber." },
      HEALTH_HOW("paciente", "consultas")[2],
    ],
    vocab: { ...PATIENT, order: "Tratamento", orders: "Tratamentos" },
    focus: ["agenda", "finance", "sales"],
    actions: [A.appointment("Nova consulta"), A.customer("Novo paciente"), A.quote("Orçamento de tratamento")],
    firstSteps: [{ text: "Cadastre os dentistas da equipe em Pessoas", module: "people" }, "Cadastre seus procedimentos em Serviços, com preço", "Cadastre os primeiros pacientes", { text: "Marque as consultas da semana na Agenda", module: "services" }],
    plan: "pro",
  },
  {
    slug: "pediatras", name: "Pediatras", business: "consultório pediátrico", group: "saude", segment: "clinic", icon: "stethoscope",
    tagline: "Consultas e retornos organizados, ficha de cada paciente e o financeiro do consultório sem planilha.",
    pains: ["Retornos marcados de cabeça e esquecidos", "Telefone e WhatsApp dos responsáveis espalhados", "Consultas particulares sem controle do que foi pago"],
    how: [
      { title: "Consultas e retornos na agenda", text: "Marque consulta e retorno por profissional. A agenda mostra o dia de cada pediatra.", module: "services" },
      { title: "Ficha do paciente com os responsáveis", text: "Guarde os contatos dos pais ou responsáveis e registre observações no histórico do paciente." },
      HEALTH_HOW("paciente", "consultas")[2],
      HEALTH_HOW("paciente", "consultas")[3],
    ],
    vocab: PATIENT,
    focus: ["agenda", "finance", "sales"],
    actions: [A.appointment("Nova consulta"), A.customer("Novo paciente"), A.expense("Lançar despesa")],
    firstSteps: [{ text: "Cadastre os médicos em Pessoas", module: "people" }, "Cadastre os tipos de consulta em Serviços, com preço", "Cadastre os pacientes e os contatos dos responsáveis", { text: "Marque as consultas e retornos na Agenda", module: "services" }],
    plan: "pro",
  },
  {
    slug: "clinicas-medicas", name: "Clínicas médicas", business: "clínica", group: "saude", segment: "clinic", icon: "stethoscope",
    tagline: "Várias especialidades, uma agenda só. Pacientes, profissionais e o caixa da clínica organizados.",
    pains: ["Cada profissional com uma agenda diferente", "Faturamento do mês difícil de conferir", "Recepção sem visão do dia"],
    how: HEALTH_HOW("paciente", "consultas e procedimentos"),
    vocab: PATIENT,
    focus: ["agenda", "finance", "sales"],
    actions: [A.appointment("Nova consulta"), A.customer("Novo paciente"), A.expense("Lançar despesa")],
    firstSteps: [{ text: "Cadastre os profissionais e departamentos em Pessoas", module: "people" }, "Cadastre consultas e procedimentos em Serviços", "Cadastre os pacientes", { text: "Organize a agenda da semana", module: "services" }],
    plan: "pro",
  },
  {
    slug: "psicologos", name: "Psicólogos e terapeutas", business: "consultório", group: "saude", segment: "clinic", icon: "stethoscope",
    tagline: "Sessões na agenda, pacotes mensais registrados, recebimentos em dia e o consultório organizado sem planilha.",
    pains: ["Sessões e remarcações anotadas em vários lugares", "Pacotes e mensalidades difíceis de acompanhar", "Faltas e remarcações sem registro"],
    how: [
      { title: "Agenda de sessões", text: "Marque cada sessão com paciente, profissional e horário, e registre faltas e remarcações.", module: "services" },
      { title: "Pacotes mensais como contrato", text: "Cadastre o pacote mensal como contrato, com valor e dia de cobrança; a cobrança de cada mês é lançada no financeiro." },
      HEALTH_HOW("paciente", "sessões")[2],
      { title: "Histórico do paciente", text: "Registre contatos e observações administrativas e veja o que o paciente já pagou e o que está em aberto." },
    ],
    vocab: { ...PATIENT, appointment: "Sessão", appointments: "Sessões" },
    focus: ["agenda", "finance"],
    actions: [A.appointment("Nova sessão"), A.customer("Novo paciente"), A.contract("Novo pacote mensal")],
    firstSteps: ["Cadastre o tipo de sessão em Serviços, com preço", "Cadastre os pacientes", "Crie os pacotes mensais em Contratos", { text: "Marque as sessões da semana", module: "services" }],
    plan: "start",
  },
  {
    slug: "fisioterapeutas", name: "Fisioterapia", business: "clínica de fisioterapia", group: "saude", segment: "clinic", icon: "stethoscope",
    tagline: "Sessões, pacotes de tratamento e a agenda dos fisioterapeutas sob controle.",
    pains: ["Pacotes de 10 sessões controlados no papel", "Agenda cheia e remarcações constantes", "Recebimento de convênio e particular misturados"],
    how: [
      HEALTH_HOW("paciente", "sessões")[0],
      { title: "Pacotes de tratamento", text: "Venda o pacote como orçamento aprovado e acompanhe o recebimento no financeiro." },
      HEALTH_HOW("paciente", "sessões")[1],
      HEALTH_HOW("paciente", "sessões")[2],
    ],
    vocab: { ...PATIENT, appointment: "Sessão", appointments: "Sessões" },
    focus: ["agenda", "finance", "sales"],
    actions: [A.appointment("Nova sessão"), A.customer("Novo paciente"), A.quote("Novo pacote")],
    firstSteps: [{ text: "Cadastre os fisioterapeutas em Pessoas", module: "people" }, "Cadastre sessões e pacotes em Serviços", "Cadastre os pacientes", { text: "Organize a agenda da semana", module: "services" }],
    plan: "pro",
  },
  {
    slug: "clinicas-de-estetica", name: "Clínicas de estética", business: "clínica de estética", group: "beleza", segment: "clinic", icon: "sparkles",
    tagline: "Procedimentos, pacotes, produtos e a agenda das profissionais num sistema só.",
    pains: ["Pacotes vendidos sem controle de sessões", "Produtos usados nos procedimentos sem controle de estoque", "Pacotes vendidos e não recebidos"],
    how: [
      HEALTH_HOW("cliente", "procedimentos")[0],
      { title: "Estoque dos produtos", text: "Controle os produtos que você usa e vende, com alerta quando chega no mínimo." },
      { title: "Pacotes e orçamentos", text: "Monte o pacote de procedimentos e, aprovado, ele entra no financeiro como conta a receber." },
      HEALTH_HOW("cliente", "procedimentos")[2],
    ],
    vocab: { ...CLIENT_SERVICE, appointment: "Procedimento", appointments: "Procedimentos" },
    focus: ["agenda", "sales", "stock"],
    actions: [A.appointment("Novo horário"), A.customer("Nova cliente"), A.quote("Novo pacote")],
    firstSteps: [{ text: "Cadastre as profissionais em Pessoas", module: "people" }, "Cadastre os procedimentos em Serviços", "Cadastre os produtos e o estoque inicial", { text: "Marque os horários da semana", module: "services" }],
    plan: "pro",
  },
  {
    slug: "veterinarios", name: "Veterinários e pet shops", business: "clínica veterinária", group: "saude", segment: "clinic", icon: "stethoscope",
    tagline: "Consultas, banho e tosa, produtos e o caixa da clínica ou do pet shop organizados.",
    pains: ["Agenda de consultas e de banho e tosa misturadas", "Ração e medicamentos acabando sem aviso", "Tutor sem histórico dos atendimentos"],
    how: [
      { title: "Agenda de consultas e serviços", text: "Consultas, vacinas e banho e tosa na agenda, por profissional.", module: "services" },
      { title: "Ficha do tutor", text: "Contatos, observações e histórico de compras e pagamentos de cada tutor." },
      { title: "Estoque de produtos", text: "Rações, medicamentos e acessórios com saldo e alerta de reposição." },
      { title: "Venda que baixa o estoque", text: "Ao confirmar a venda, o estoque baixa e o valor entra no financeiro." },
    ],
    vocab: { customer: "Tutor", customers: "Tutores", order: "Venda", orders: "Vendas", appointment: "Atendimento", appointments: "Atendimentos" },
    focus: ["agenda", "sales", "stock"],
    actions: [A.appointment("Novo atendimento"), A.order("Nova venda"), A.customer("Novo tutor")],
    firstSteps: ["Cadastre os serviços (consulta, vacina, banho e tosa)", "Cadastre os produtos e o estoque inicial", "Cadastre os tutores", { text: "Marque os atendimentos da semana", module: "services" }],
    plan: "pro",
  },

  // ——— Beleza ———
  {
    slug: "saloes-de-beleza", name: "Salões de beleza", business: "salão", group: "beleza", segment: "salon", icon: "scissors",
    tagline: "Agenda das profissionais, clientes fiéis, produtos e o caixa do salão sem caderno.",
    pains: ["Agenda no caderno e horários batendo", "Produtos acabando no meio do atendimento", "Não saber o faturamento do mês"],
    how: [
      { title: "Agenda por profissional", text: "Cada profissional com seus horários e serviços, e a recepção vendo o dia inteiro.", module: "services" },
      { title: "Clientes e histórico", text: "Contatos, observações, compras e quanto cada cliente já gastou." },
      { title: "Estoque de produtos", text: "Produtos de uso e de revenda com saldo e alerta de reposição." },
      { title: "Caixa do salão", text: "Recebimentos e despesas do mês, com o resultado na tela." },
    ],
    vocab: CLIENT_SERVICE,
    focus: ["agenda", "sales", "stock"],
    actions: [A.appointment("Novo horário"), A.customer("Nova cliente"), A.order("Nova venda")],
    firstSteps: [{ text: "Cadastre as profissionais em Pessoas", module: "people" }, "Cadastre os serviços com preço", "Cadastre os produtos de revenda", { text: "Marque os horários da semana", module: "services" }],
    plan: "start",
  },
  {
    slug: "barbearias", name: "Barbearias", business: "barbearia", group: "beleza", segment: "salon", icon: "scissors",
    tagline: "Horários dos barbeiros, clientes, produtos e o caixa da barbearia organizados.",
    pains: ["Horários marcados pelo WhatsApp e esquecidos", "Pomadas e produtos sem controle", "Caixa do dia fechado no olho"],
    how: [
      { title: "Agenda por barbeiro", text: "Cada barbeiro com seus horários. A agenda mostra quem está livre.", module: "services" },
      { title: "Clientes e histórico", text: "Contatos, observações e compras de cada cliente." },
      { title: "Venda de produtos", text: "Pomadas e acessórios com estoque que baixa sozinho na venda." },
      { title: "Caixa do mês", text: "Entradas e despesas da barbearia num painel simples." },
    ],
    vocab: CLIENT_SERVICE,
    focus: ["agenda", "sales", "finance"],
    actions: [A.appointment("Novo horário"), A.order("Vender produto"), A.customer("Novo cliente")],
    firstSteps: [{ text: "Cadastre os barbeiros em Pessoas", module: "people" }, "Cadastre os cortes e serviços com preço", "Cadastre os produtos de revenda", { text: "Marque os horários do dia", module: "services" }],
    plan: "start",
  },

  // ——— Alimentação ———
  {
    slug: "restaurantes", name: "Restaurantes", business: "restaurante", group: "alimentacao", segment: "restaurant", icon: "utensils",
    tagline: "Insumos, ficha técnica com custo de cada prato, compras e o resultado do restaurante.",
    pains: ["Não saber quanto custa cada prato", "Insumo acabando ou estragando no estoque", "Compras de fornecedor sem controle"],
    how: [
      { title: "Ficha técnica e custo do prato", text: "Monte a ficha técnica com os insumos e veja o custo de cada prato.", module: "production" },
      { title: "Estoque de insumos", text: "Saldo de cada insumo, movimentações e alerta quando chega no mínimo." },
      { title: "Compras de fornecedores", text: "Pedido de compra, recebimento que dá entrada no estoque e conta a pagar no financeiro.", module: "purchasing" },
      { title: "Resultado do mês (DRE)", text: "Receitas, custos e despesas organizados para ver se o restaurante dá lucro." },
    ],
    vocab: SHOP,
    focus: ["stock", "finance", "production"],
    actions: [A.purchase("Comprar insumos"), A.stockMove("Movimentar estoque"), A.expense("Lançar despesa")],
    firstSteps: ["Cadastre os insumos e o estoque inicial", { text: "Cadastre os fornecedores", module: "purchasing" }, { text: "Monte a ficha técnica dos pratos principais", module: "production" }, "Lance as despesas fixas do mês"],
    plan: "business",
  },
  {
    slug: "lanchonetes-e-delivery", name: "Lanchonetes e delivery", business: "lanchonete", group: "alimentacao", segment: "restaurant", icon: "utensils",
    tagline: "Vendas, insumos, compras e o caixa do delivery sem planilha.",
    pains: ["Vendas do dia anotadas em vários lugares", "Embalagem e insumo acabando sem aviso", "Lucro real do delivery desconhecido"],
    how: [
      { title: "Vendas registradas", text: "Cada venda com seus itens. Confirmada, baixa o estoque e entra no caixa." },
      { title: "Estoque de insumos e embalagens", text: "Saldo e alerta de reposição para não faltar nada no pico." },
      { title: "Compras de fornecedores", text: "Pedidos de compra com entrada no estoque e conta a pagar.", module: "purchasing" },
      { title: "Caixa e resultado", text: "Faturamento, despesas e o resultado do mês." },
    ],
    vocab: SHOP,
    focus: ["sales", "stock", "finance"],
    actions: [A.order("Nova venda"), A.purchase("Comprar insumos"), A.expense("Lançar despesa")],
    firstSteps: ["Cadastre os produtos do cardápio com preço", "Cadastre insumos e embalagens com estoque mínimo", { text: "Cadastre os fornecedores", module: "purchasing" }, "Registre as vendas do dia"],
    plan: "pro",
  },
  {
    slug: "padarias", name: "Padarias e confeitarias", business: "padaria", group: "alimentacao", segment: "restaurant", icon: "utensils",
    tagline: "Produção com ficha técnica, insumos, encomendas e o caixa da padaria.",
    pains: ["Custo real de cada pão e bolo desconhecido", "Farinha e insumos sem controle", "Encomendas anotadas no papel"],
    how: [
      { title: "Produção com ficha técnica", text: "Ordem de produção que consome os insumos e calcula o custo real.", module: "production" },
      { title: "Estoque de insumos", text: "Saldo, movimentações e alerta de reposição." },
      { title: "Encomendas como orçamento e pedido", text: "Registre a encomenda com data de entrega e acompanhe até receber." },
      { title: "Caixa e DRE", text: "Faturamento, custos e despesas do mês." },
    ],
    vocab: { ...SHOP, order: "Encomenda", orders: "Encomendas" },
    focus: ["production", "stock", "sales"],
    actions: [A.production("Nova produção"), A.order("Nova encomenda"), A.purchase("Comprar insumos")],
    firstSteps: ["Cadastre os insumos e o estoque inicial", { text: "Monte as fichas técnicas dos produtos", module: "production" }, { text: "Cadastre os fornecedores", module: "purchasing" }, "Registre as encomendas da semana"],
    plan: "business",
  },

  // ——— Comércio ———
  {
    slug: "mercados", name: "Mercados e mercearias", business: "mercado", group: "comercio", segment: "retail", icon: "store",
    tagline: "Estoque de cada produto, compras de fornecedores, contas a pagar e o caixa do mercado.",
    pains: ["Produto faltando na prateleira sem ninguém perceber", "Compras de fornecedor sem conferência", "Boletos de fornecedor vencendo"],
    how: [
      { title: "Estoque com alerta de reposição", text: "Saldo de cada produto, com aviso quando chega no mínimo." },
      { title: "Compras com recebimento", text: "Pedido de compra ao fornecedor; ao receber, o estoque entra e a conta a pagar nasce.", module: "purchasing" },
      { title: "Contas a pagar e receber", text: "Boletos de fornecedor e vendas a prazo com vencimento, sem esquecer nenhum." },
      { title: "Inventário", text: "Contagem do estoque com ajuste automático das diferenças." },
    ],
    vocab: SHOP,
    focus: ["stock", "finance", "sales"],
    actions: [A.purchase("Pedido de compra"), A.stockMove("Movimentar estoque"), A.order("Nova venda")],
    firstSteps: ["Cadastre os produtos com estoque mínimo", { text: "Cadastre os fornecedores", module: "purchasing" }, "Lance o estoque inicial (ou faça um inventário)", "Lance os boletos a pagar do mês"],
    plan: "pro",
  },
  {
    slug: "lojas-de-roupas", name: "Lojas de roupas e calçados", business: "loja", group: "comercio", segment: "retail", icon: "store",
    tagline: "Vendas, estoque por produto, clientes fiéis e o financeiro da loja.",
    pains: ["Estoque de cada peça sem controle", "Clientes que compram sempre sem cadastro", "Vendas a prazo esquecidas"],
    how: [
      { title: "Venda que baixa o estoque", text: "Confirmou a venda, o estoque baixa e o valor entra no financeiro." },
      { title: "Clientes e histórico de compras", text: "Saiba quem compra, quanto e quando." },
      { title: "Estoque e reposição", text: "Saldo por produto e alerta de mínimo." },
      { title: "Vendas a prazo", text: "Contas a receber com vencimento e aviso de atraso." },
    ],
    vocab: SHOP,
    focus: ["sales", "stock", "finance"],
    actions: [A.order("Nova venda"), A.customer("Nova cliente"), A.product("Novo produto")],
    firstSteps: ["Cadastre os produtos e o estoque inicial", "Cadastre os clientes frequentes", "Registre as vendas", "Lance as despesas da loja"],
    plan: "start",
  },
  {
    slug: "materiais-de-construcao", name: "Materiais de construção", business: "loja de materiais", group: "comercio", segment: "retail", icon: "store",
    tagline: "Orçamentos que viram venda, estoque com reposição e compras de fornecedores.",
    pains: ["Orçamentos feitos à mão e esquecidos", "Estoque grande e difícil de conferir", "Entregas e vendas a prazo sem controle"],
    how: [
      { title: "Orçamento que vira pedido", text: "Faça o orçamento, envie ao cliente e converta em pedido quando aprovar." },
      { title: "Estoque em vários depósitos", text: "Saldo por depósito, transferências e alerta de reposição." },
      { title: "Compras com recebimento", text: "Entrada no estoque e conta a pagar automáticas.", module: "purchasing" },
      { title: "Contas a receber", text: "Vendas a prazo com vencimento e aviso de atraso." },
    ],
    vocab: B2B,
    focus: ["sales", "stock", "finance"],
    actions: [A.quote("Novo orçamento"), A.order("Novo pedido"), A.purchase("Pedido de compra")],
    firstSteps: ["Cadastre os produtos e depósitos", { text: "Cadastre os fornecedores", module: "purchasing" }, "Lance o estoque inicial", "Faça os primeiros orçamentos"],
    plan: "pro",
  },
  {
    slug: "distribuidoras", name: "Distribuidoras e atacado", business: "distribuidora", group: "comercio", segment: "retail", icon: "truck",
    tagline: "Pedidos de clientes, estoque em vários depósitos, compras e o financeiro da distribuidora.",
    pains: ["Pedidos de muitos clientes por vários canais", "Estoque em mais de um depósito", "Inadimplência difícil de acompanhar"],
    how: [
      { title: "Pedidos com itens e entrega", text: "Pedido confirmado baixa o estoque, gera a conta a receber e acompanha a entrega." },
      { title: "Vários depósitos", text: "Saldo por depósito e transferências entre eles." },
      { title: "Funil de vendas", text: "Oportunidades com clientes por etapa, para não perder negócio." },
      { title: "Inadimplência", text: "Recebimentos vencidos em destaque no painel." },
    ],
    vocab: B2B,
    focus: ["sales", "stock", "finance"],
    actions: [A.order("Novo pedido"), A.quote("Novo orçamento"), A.purchase("Pedido de compra")],
    firstSteps: ["Cadastre produtos e depósitos", "Cadastre os clientes", { text: "Cadastre os fornecedores", module: "purchasing" }, "Lance o estoque inicial", "Registre os pedidos"],
    plan: "pro",
  },

  // ——— Serviços ———
  {
    slug: "prestadores-de-servicos", name: "Prestadores de serviços", business: "empresa de serviços", group: "servicos", segment: "services", icon: "briefcase",
    tagline: "Ordens de serviço, técnicos, agenda, contratos mensais e o financeiro da empresa.",
    pains: ["Serviço feito e não cobrado", "Técnicos sem agenda organizada", "Contratos mensais sem controle de cobrança"],
    how: [
      { title: "Ordens de serviço", text: "Abra a OS, defina o técnico e acompanhe até concluir.", module: "services" },
      { title: "Agenda da equipe", text: "Horários de cada técnico ou profissional.", module: "services" },
      { title: "Contratos recorrentes", text: "Contratos com valor mensal e dia de cobrança." },
      { title: "Financeiro", text: "Contas a receber, a pagar e o resultado do mês." },
    ],
    vocab: B2B,
    focus: ["services", "finance", "agenda"],
    actions: [A.serviceOrder("Nova OS"), A.quote("Novo orçamento"), A.customer("Novo cliente")],
    firstSteps: [{ text: "Cadastre a equipe em Pessoas", module: "people" }, "Cadastre os serviços com preço", "Cadastre os clientes", { text: "Abra as ordens de serviço da semana", module: "services" }],
    plan: "pro",
  },
  {
    slug: "agencias-e-consultorias", name: "Agências e consultorias", business: "agência", group: "servicos", segment: "services", icon: "briefcase",
    tagline: "Funil de clientes, propostas, contratos mensais, tarefas da equipe e o financeiro.",
    pains: ["Propostas enviadas e esquecidas", "Contratos mensais sem controle", "Equipe sem visão das entregas"],
    how: [
      { title: "Funil de vendas", text: "Oportunidades por etapa, do primeiro contato ao fechamento." },
      { title: "Propostas (orçamentos)", text: "Monte a proposta e converta em pedido ou contrato quando o cliente aprovar." },
      { title: "Contratos mensais", text: "Valor mensal e dia de cobrança de cada cliente." },
      { title: "Tarefas da equipe", text: "Tarefas com responsável, prioridade e prazo." },
    ],
    vocab: B2B,
    focus: ["sales", "finance", "services"],
    actions: [A.quote("Nova proposta"), A.contract("Novo contrato"), A.customer("Novo cliente")],
    firstSteps: ["Cadastre os clientes atuais", "Cadastre os contratos mensais", "Monte o funil com as oportunidades abertas", "Crie as tarefas da equipe"],
    plan: "pro",
  },
  {
    slug: "academias", name: "Academias e estúdios", business: "academia", group: "servicos", segment: "services", icon: "briefcase",
    tagline: "Alunos, planos mensais, aulas na agenda e as mensalidades em dia.",
    pains: ["Mensalidades atrasadas sem ninguém perceber", "Aulas e horários de personal desorganizados", "Alunos que somem sem aviso"],
    how: [
      { title: "Planos como contrato", text: "Cada aluno com seu plano, valor e dia de cobrança." },
      { title: "Agenda de aulas", text: "Aulas individuais e avaliações com aluno, professor e horário.", module: "services" },
      { title: "Mensalidades em dia", text: "Lance as mensalidades no financeiro e veja as vencidas em destaque no painel." },
      { title: "Cadastro de alunos", text: "Contatos e histórico de cada aluno." },
    ],
    vocab: { customer: "Aluno", customers: "Alunos", order: "Matrícula", orders: "Matrículas", appointment: "Aula", appointments: "Aulas" },
    focus: ["finance", "agenda"],
    actions: [A.customer("Novo aluno"), A.contract("Nova matrícula"), A.appointment("Nova aula")],
    firstSteps: [{ text: "Cadastre os professores em Pessoas", module: "people" }, "Cadastre os planos em Serviços", "Cadastre os alunos e as matrículas", { text: "Organize a agenda de aulas", module: "services" }],
    plan: "start",
  },
  {
    slug: "oficinas-mecanicas", name: "Oficinas mecânicas", business: "oficina", group: "servicos", segment: "workshop", icon: "car",
    tagline: "Orçamento, ordem de serviço, peças em estoque e o financeiro da oficina.",
    pains: ["Orçamento aprovado por WhatsApp e perdido", "Peças usadas sem baixa no estoque", "Serviço entregue e não cobrado"],
    how: [
      { title: "Orçamento que vira serviço", text: "Monte o orçamento com peças e mão de obra; aprovado, vira pedido." },
      { title: "Ordem de serviço com mecânico", text: "Abra a OS, defina o mecânico e acompanhe até a entrega.", module: "services" },
      { title: "Estoque de peças", text: "Saldo de cada peça e alerta de reposição." },
      { title: "Contas a receber", text: "Cada serviço entregue entra no financeiro." },
    ],
    vocab: B2B,
    focus: ["services", "stock", "finance"],
    actions: [A.quote("Novo orçamento"), A.serviceOrder("Nova OS"), A.customer("Novo cliente")],
    firstSteps: [{ text: "Cadastre os mecânicos em Pessoas", module: "people" }, "Cadastre as peças e o estoque inicial", "Cadastre os serviços de mão de obra", { text: "Abra as OS em andamento", module: "services" }],
    plan: "pro",
  },

  // ——— Indústria e construção ———
  {
    slug: "industrias", name: "Indústrias e fábricas", business: "indústria", group: "industria", segment: "industry", icon: "factory",
    tagline: "Ficha técnica, ordens de produção com custo real, estoque de insumos e compras.",
    pains: ["Custo real do produto desconhecido", "Matéria-prima faltando no meio da produção", "Compras sem planejamento"],
    how: [
      { title: "Ficha técnica (BOM)", text: "Componentes e quantidades de cada produto acabado.", module: "production" },
      { title: "Ordem de produção com custo real", text: "Consome os insumos do estoque e calcula o custo de verdade.", module: "production" },
      { title: "Estoque de insumos", text: "Saldo de insumos com alerta de reposição." },
      { title: "Compras de insumos", text: "Pedidos de compra com entrada no estoque e conta a pagar.", module: "purchasing" },
      { title: "Vendas e financeiro", text: "Pedidos de clientes, contas a receber e DRE." },
    ],
    vocab: B2B,
    focus: ["production", "stock", "sales"],
    actions: [A.production("Nova ordem de produção"), A.purchase("Pedido de compra"), A.order("Novo pedido")],
    firstSteps: ["Cadastre insumos e produtos acabados", { text: "Monte as fichas técnicas", module: "production" }, "Lance o estoque inicial", { text: "Abra a primeira ordem de produção", module: "production" }],
    plan: "business",
  },
  {
    slug: "construtoras", name: "Construtoras e reformas", business: "construtora", group: "industria", segment: "construction", icon: "hard-hat",
    tagline: "Orçamentos de obra, compras de material, contratos e o financeiro de cada obra.",
    pains: ["Gastos de cada obra misturados", "Material comprado sem controle", "Recebimentos atrasados"],
    how: [
      { title: "Orçamento de obra", text: "Monte o orçamento com materiais e serviços e acompanhe a aprovação." },
      { title: "Centro de custo por obra", text: "Marque cada despesa e receita com o centro de custo da obra para separar os gastos de cada uma." },
      { title: "Compras de material", text: "Pedidos de compra com recebimento e conta a pagar.", module: "purchasing" },
      { title: "Contratos", text: "Contratos com valor e dia de cobrança." },
    ],
    vocab: B2B,
    focus: ["finance", "sales", "stock"],
    actions: [A.quote("Novo orçamento"), A.purchase("Comprar material"), A.expense("Lançar despesa")],
    firstSteps: ["Crie um centro de custo para cada obra", { text: "Cadastre os fornecedores", module: "purchasing" }, "Cadastre os clientes e contratos", "Lance as despesas por obra"],
    plan: "pro",
  },

  // ——— Educação, eventos e transporte ———
  {
    slug: "escolas-e-cursos", name: "Escolas e cursos", business: "escola", group: "educacao", segment: "education", icon: "graduation-cap",
    tagline: "Alunos, matrículas, mensalidades e as aulas organizadas.",
    pains: ["Mensalidades atrasadas sem controle", "Matrículas em planilhas", "Agenda de aulas e professores desorganizada"],
    how: [
      { title: "Matrícula como contrato", text: "Cada aluno com valor mensal e dia de cobrança." },
      { title: "Mensalidades em dia", text: "Lance as mensalidades no financeiro e veja as vencidas em destaque no painel." },
      { title: "Agenda de aulas", text: "Aulas com aluno, professor e horário.", module: "services" },
      { title: "Cadastro de alunos e responsáveis", text: "Contatos e histórico de cada aluno." },
    ],
    vocab: { customer: "Aluno", customers: "Alunos", order: "Matrícula", orders: "Matrículas", appointment: "Aula", appointments: "Aulas" },
    focus: ["finance", "agenda"],
    actions: [A.customer("Novo aluno"), A.contract("Nova matrícula"), A.appointment("Nova aula")],
    firstSteps: [{ text: "Cadastre os professores em Pessoas", module: "people" }, "Cadastre os cursos em Serviços", "Cadastre alunos e matrículas", { text: "Organize as aulas na agenda", module: "services" }],
    plan: "start",
  },
  {
    slug: "eventos-e-buffets", name: "Eventos e buffets", business: "empresa de eventos", group: "educacao", segment: "events", icon: "calendar-heart",
    tagline: "Orçamentos de festa, contratos, fornecedores e o financeiro de cada evento.",
    pains: ["Orçamentos enviados e esquecidos", "Sinal e parcelas do cliente sem controle", "Fornecedores e compras espalhados"],
    how: [
      { title: "Orçamento do evento", text: "Monte o orçamento e converta em pedido quando o cliente fechar." },
      { title: "Contas a receber por parcela", text: "Sinal e parcelas com vencimento e aviso de atraso." },
      { title: "Fornecedores e compras", text: "Pedidos de compra aos fornecedores, com conta a pagar no financeiro.", module: "purchasing" },
      { title: "Centro de custo por evento", text: "Marque cada despesa e receita com o centro de custo do evento para separar os gastos de cada um." },
    ],
    vocab: B2B,
    focus: ["sales", "finance"],
    actions: [A.quote("Novo orçamento"), A.customer("Novo cliente"), A.expense("Lançar despesa")],
    firstSteps: ["Cadastre seus pacotes em Serviços", { text: "Cadastre os fornecedores", module: "purchasing" }, "Faça os orçamentos em aberto", "Crie um centro de custo para cada evento"],
    plan: "pro",
  },
  {
    slug: "transportadoras", name: "Transportadoras e fretes", business: "transportadora", group: "educacao", segment: "transport", icon: "route",
    tagline: "Fretes como pedidos, clientes, despesas da frota e o resultado do mês.",
    pains: ["Fretes feitos e não cobrados", "Combustível e manutenção sem controle", "Não saber o lucro de cada mês"],
    how: [
      { title: "Frete como pedido", text: "Registre o frete com cliente e valor; confirmado, vira conta a receber." },
      { title: "Despesas da frota", text: "Combustível, pedágio e manutenção por categoria ou centro de custo." },
      { title: "Clientes e contratos", text: "Clientes recorrentes com contrato mensal." },
      { title: "Resultado do mês", text: "DRE com receitas e despesas." },
    ],
    vocab: { customer: "Cliente", customers: "Clientes", order: "Frete", orders: "Fretes" },
    focus: ["sales", "finance"],
    actions: [A.order("Novo frete"), A.expense("Lançar despesa"), A.customer("Novo cliente")],
    firstSteps: ["Cadastre os tipos de frete em Serviços", "Cadastre os clientes", "Crie categorias de despesa da frota", "Registre os fretes do mês"],
    plan: "pro",
  },
];

/** Módulo de que cada destaque do painel depende. */
export const FOCUS_MODULE: Record<Focus, string> = { agenda: "services", services: "services", production: "production", stock: "inventory", sales: "sales", finance: "finance" };

/**
 * O nicho visto pelo que a empresa pode usar: tira destaques, atalhos, passos e explicações
 * que dependem de um módulo fora do plano (ex.: Produção na padaria com plano Pro).
 */
export function nicheForModules(niche: Niche, has: (module: string) => boolean): Niche {
  const focus = niche.focus.filter((f) => has(FOCUS_MODULE[f]));
  return {
    ...niche,
    focus: focus.length ? focus : ["finance"],
    actions: niche.actions.filter((a) => has(a.module)),
    firstSteps: niche.firstSteps.filter((st) => typeof st === "string" || has(st.module)),
    how: niche.how.filter((h) => !h.module || has(h.module)),
  };
}

/** O nicho manda cadastrar a equipe em Pessoas? (nesse caso o módulo já vem marcado, se o plano incluir) */
export const nicheUsesPeople = (niche: Niche) => niche.firstSteps.some((st) => typeof st !== "string" && st.module === "people");

export const NICHE_BY_SLUG = new Map(NICHES.map((n) => [n.slug, n]));

export function getNiche(slug: string | null | undefined): Niche | undefined {
  return slug ? NICHE_BY_SLUG.get(slug) : undefined;
}

/** Nicho válido para o segmento? Evita gravar combinações incoerentes. */
export function nicheMatchesSegment(slug: string, segment: string): boolean {
  return NICHE_BY_SLUG.get(slug)?.segment === segment;
}

/** Vocabulário padrão quando a empresa não escolheu nicho. */
export const DEFAULT_VOCAB: Vocab = B2B;

export function vocabFor(slug: string | null | undefined): Vocab {
  return getNiche(slug)?.vocab ?? DEFAULT_VOCAB;
}

/** Nichos cujo cliente é uma pessoa (paciente, aluno…), e não uma empresa. */
export function nicheServesPeople(slug: string | null | undefined): boolean {
  const n = getNiche(slug);
  return Boolean(n && (n.group === "saude" || n.group === "beleza" || n.slug === "academias" || n.slug === "escolas-e-cursos"));
}

/** Cadastro de cliente em nicho que atende pessoas: "Nome" e já como pessoa física. Nos demais, devolve o mesmo objeto. */
export function personalizeCustomerForm<T extends { key: string; fields: { name: string; label: string; defaultValue?: string | number | boolean }[] }>(
  def: T,
  slug: string | null | undefined,
): T {
  if (def.key !== "crm/clientes" || !nicheServesPeople(slug)) return def;
  return {
    ...def,
    fields: def.fields.map((f) => (f.name === "name" ? { ...f, label: "Nome" } : f.name === "kind" ? { ...f, defaultValue: "person" } : f)),
  };
}

/**
 * Troca "Cliente(s)" pelo termo do nicho (Paciente, Aluno, Tutor…) em títulos, colunas e campos.
 * Sem nicho, ou com nicho que usa "Cliente", devolve o mesmo objeto.
 */
export function localizeCustomer<T extends { key: string; title: string; singular: string; description?: string; columns?: { label: string }[]; fields?: { label: string }[]; filters?: { label: string }[] }>(
  def: T,
  slug: string | null | undefined,
): T {
  const v = vocabFor(slug);
  if (v.customer === "Cliente") return def;
  const swap = (label: string) => (label === "Cliente" ? v.customer : label === "Clientes" ? v.customers : label);
  const out: T = {
    ...def,
    columns: def.columns?.map((c) => ({ ...c, label: swap(c.label) })),
    fields: def.fields?.map((f) => ({ ...f, label: swap(f.label) })),
    filters: def.filters?.map((f) => ({ ...f, label: swap(f.label) })),
  };
  if (def.key === "crm/clientes") {
    out.title = v.customers;
    out.singular = v.customer.toLowerCase();
    if (def.description) out.description = def.description.replace(/clientes/gi, v.customers.toLowerCase());
  }
  return out;
}
