export type ID = string

export interface Config {
  nomeLoja: string
  /** R$ por kWh na conta de luz */
  kwhPreco: number
  /** consumo médio da impressora em watts */
  impressoraWatts: number
  /** depreciação + manutenção por hora de impressão (R$/h) */
  custoHoraMaquina: number
  /** valor da sua hora de trabalho manual: acabamento, pintura, montagem (R$/h) */
  valorHoraTrabalho: number
  /** % de peças que falham / precisam reimprimir */
  taxaFalhaPct: number
  /** lucro desejado como % do preço de venda */
  margemPadraoPct: number
  /** metas mensais (0 = sem meta) */
  metaFaturamento: number
  metaLucro: number
  /** imposto sobre a venda (% do valor vendido), ex.: Simples Nacional */
  impostoPct: number
  /** textos e contatos do site da loja */
  site: ConfigSite
}

export interface ConfigSite {
  /** número que recebe os pedidos, com DDD */
  whatsapp: string
  instagram: string
  cidade: string
  /** e-mail que recebe aviso de pedido (vazio = e-mail do dono) */
  emailNotificacao: string
  titulo: string
  subtitulo: string
  sobre: string
  entrega: string
  pagamento: string
  prazoPadrao: string
  /** faixa de aviso no topo do site (promoção, recesso…) */
  aviso: string
}

/** como o produto aparece no site */
export interface SiteProduto {
  publicado: boolean
  fotos: string[]
  descricao: string
  /** preço promocional (0 = sem promoção) */
  precoPromo: number
  destaque: boolean
  /** cores que o cliente pode escolher, separadas por vírgula */
  cores: string
  /** prazo de produção mostrado no site */
  prazo: string
  ordem: number
}

export interface Impressora {
  id: ID
  nome: string
  watts: number
  /** custo por hora de uso (calculado: valor pago ÷ vida útil + manutenção) */
  custoHora: number
  /** quanto foi pago na impressora (entra em Investimentos) */
  valorPago: number
  dataCompra: string
  /** horas de impressão que ela deve durar */
  vidaUtilHoras: number
  /** bicos, correias, mesa… por hora de uso (R$/h) */
  manutencaoHora: number
  /** fazer manutenção a cada X horas impressas (0 = sem aviso) */
  intervaloManutencaoH: number
  /** horas que a impressora já tinha antes de usar o sistema */
  horasIniciais: number
}

/** impressão que deu errado: gasta filamento e tempo de máquina */
export interface Falha {
  id: ID
  data: string
  impressoraId: ID
  materiais: Material[]
  horas: number
  motivo: string
  descricao: string
}

/** embalagem, ímã, argola, tinta… com estoque próprio */
export interface Insumo {
  id: ID
  nome: string
  categoria: string
  /** un, m, ml, g… */
  unidade: string
  precoUnit: number
  estoqueInicial: number
  minimo: number
}

export interface UsoInsumo {
  insumoId: ID
  qtd: number
}

export interface Investimento {
  id: ID
  data: string
  categoria: string
  descricao: string
  valor: number
}

/** um filamento usado na peça (peças multicor têm vários) */
export interface Material {
  filamentoId: ID
  gramas: number
}

export interface Filamento {
  id: ID
  material: string
  cor: string
  marca: string
  precoKg: number
  /** estoque de partida (ajustes manuais mudam este número) */
  estoqueInicialG: number
  minimoG: number
}

export interface Produto {
  id: ID
  nome: string
  categoria: string
  materiais: Material[]
  impressoraId: ID
  horas: number
  minutosTrabalho: number
  insumos: UsoInsumo[]
  /** outros custos avulsos (R$ por unidade) */
  extras: number
  preco: number
  site: SiteProduto
}

export interface Canal {
  id: ID
  nome: string
  taxaPct: number
  taxaFixa: number
}

export type StatusVenda = 'orcamento' | 'producao' | 'pronto' | 'entregue' | 'cancelado'

export interface ItemVenda {
  id: ID
  produtoId: ID
  descricao: string
  qtd: number
  precoUnit: number
  materiais: Material[]
  impressoraId: ID
  horas: number
  minutosTrabalho: number
  insumos: UsoInsumo[]
  extras: number
  /** custo calculado no momento da venda (não muda se os preços mudarem depois) */
  custoUnit: number
}

export interface Venda {
  id: ID
  numero: number
  data: string
  /** data combinada de entrega (opcional) */
  prazo: string
  cliente: string
  contato: string
  canalId: ID
  taxaPct: number
  taxaFixa: number
  /** imposto copiado dos Ajustes no momento da venda */
  impostoPct: number
  itens: ItemVenda[]
  freteCobrado: number
  custoEnvio: number
  desconto: number
  status: StatusVenda
  pago: boolean
  obs: string
  /** 'site' quando o pedido veio do site da loja */
  origem?: string
  criadoEm?: string
}

export interface Despesa {
  id: ID
  data: string
  categoria: string
  descricao: string
  valor: number
  /** só para compras de filamento: entra no estoque */
  filamentoId?: ID
  gramas?: number
  /** compra de insumo: entra no estoque */
  insumoId?: ID
  qtd?: number
  /** manutenção: qual impressora */
  impressoraId?: ID
}

export interface DB {
  versao: 1
  config: Config
  filamentos: Filamento[]
  produtos: Produto[]
  canais: Canal[]
  vendas: Venda[]
  despesas: Despesa[]
  impressoras: Impressora[]
  insumos: Insumo[]
  investimentos: Investimento[]
  falhas: Falha[]
}
