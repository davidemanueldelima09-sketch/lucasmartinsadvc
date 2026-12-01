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
}

export interface Impressora {
  id: ID
  nome: string
  watts: number
  /** depreciação + manutenção por hora (R$/h) */
  custoHora: number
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
  /** embalagem, peças compradas, tinta, ímãs… (R$ por unidade) */
  extras: number
  preco: number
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
  itens: ItemVenda[]
  freteCobrado: number
  custoEnvio: number
  desconto: number
  status: StatusVenda
  pago: boolean
  obs: string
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
}
