import type { Canal, DB, Despesa, Filamento, Material, Venda } from './types'

export const CAT_FILAMENTO = 'Compra de filamento'
export const CATEGORIAS_DESPESA = [
  CAT_FILAMENTO,
  'Energia',
  'Manutenção / peças',
  'Embalagem',
  'Marketing / anúncios',
  'Aluguel',
  'Internet / software',
  'Impostos',
  'Equipamentos',
  'Outros',
]

export const STATUS: Record<Venda['status'], string> = {
  orcamento: 'Orçamento',
  producao: 'Em produção',
  pronto: 'Pronto',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

export interface Custo {
  material: number
  energia: number
  maquina: number
  trabalho: number
  falha: number
  extras: number
  total: number
}

export interface ParamCusto {
  materiais: Material[]
  impressoraId: string
  horas: number
  minutosTrabalho: number
  extras: number
}

export function custoProducao(db: Pick<DB, 'config' | 'filamentos' | 'impressoras'>, p: ParamCusto): Custo {
  const cfg = db.config
  const imp = db.impressoras.find((i) => i.id === p.impressoraId)
  const watts = imp ? imp.watts : cfg.impressoraWatts
  const custoHora = imp ? imp.custoHora : cfg.custoHoraMaquina
  const material = (p.materiais || []).reduce((s, m) => {
    const f = db.filamentos.find((x) => x.id === m.filamentoId)
    return s + ((m.gramas || 0) / 1000) * (f?.precoKg || 0)
  }, 0)
  const energia = (p.horas || 0) * ((watts || 0) / 1000) * (cfg.kwhPreco || 0)
  const maquina = (p.horas || 0) * (custoHora || 0)
  const falha = (material + energia + maquina) * ((cfg.taxaFalhaPct || 0) / 100)
  const trabalho = ((p.minutosTrabalho || 0) / 60) * (cfg.valorHoraTrabalho || 0)
  const extras = p.extras || 0
  return { material, energia, maquina, trabalho, falha, extras, total: material + energia + maquina + falha + trabalho + extras }
}

export const pesoTotal = (m: Material[]) => (m || []).reduce((s, x) => s + (x.gramas || 0), 0)

export function nomeMateriais(db: Pick<DB, 'filamentos'>, m: Material[]): string {
  const nomes = (m || []).map((x) => {
    const f = db.filamentos.find((y) => y.id === x.filamentoId)
    return f ? `${f.material} ${f.cor}`.trim() : ''
  }).filter(Boolean)
  return nomes.length > 2 ? `${nomes.slice(0, 2).join(', ')} +${nomes.length - 2}` : nomes.join(', ')
}

/** preço para que, depois das taxas do canal, sobre `margemPct`% do preço como lucro */
export function precoSugerido(custo: number, margemPct: number, canal?: Pick<Canal, 'taxaPct' | 'taxaFixa'>): number {
  const denom = 1 - (canal?.taxaPct || 0) / 100 - margemPct / 100
  if (denom <= 0.05) return NaN
  return (custo + (canal?.taxaFixa || 0)) / denom
}

export const vendaAtiva = (v: Venda) => v.status !== 'orcamento' && v.status !== 'cancelado'

export function totaisVenda(v: Venda) {
  const subtotal = v.itens.reduce((s, i) => s + i.qtd * i.precoUnit, 0)
  const receita = subtotal + (v.freteCobrado || 0) - (v.desconto || 0)
  const taxas = v.itens.length ? receita * ((v.taxaPct || 0) / 100) + (v.taxaFixa || 0) : 0
  const custo = v.itens.reduce((s, i) => s + i.qtd * i.custoUnit, 0)
  const lucro = receita - taxas - custo - (v.custoEnvio || 0)
  return { subtotal, receita, taxas, custo, lucro, margem: receita > 0 ? lucro / receita : 0 }
}

export function estoqueFilamento(db: DB, f: Filamento): number {
  const compras = db.despesas
    .filter((d) => d.filamentoId === f.id)
    .reduce((s, d) => s + (d.gramas || 0), 0)
  let consumo = 0
  for (const v of db.vendas) {
    if (!vendaAtiva(v)) continue
    for (const i of v.itens) for (const m of i.materiais || []) if (m.filamentoId === f.id) consumo += i.qtd * (m.gramas || 0)
  }
  return f.estoqueInicialG + compras - consumo
}

export const despesaOperacional = (d: Despesa) => d.categoria !== CAT_FILAMENTO

export function resumoPeriodo(db: DB, inicio: string, fim: string) {
  const dentro = (data: string) => data >= inicio && data <= fim
  const vendas = db.vendas.filter((v) => vendaAtiva(v) && dentro(v.data))
  const despesas = db.despesas.filter((d) => dentro(d.data))
  let faturamento = 0, custo = 0, taxas = 0, envio = 0, lucroVendas = 0
  for (const v of vendas) {
    const t = totaisVenda(v)
    faturamento += t.receita
    custo += t.custo
    taxas += t.taxas
    envio += v.custoEnvio || 0
    lucroVendas += t.lucro
  }
  const operacionais = despesas.filter(despesaOperacional).reduce((s, d) => s + d.valor, 0)
  const comprasFilamento = despesas.filter((d) => !despesaOperacional(d)).reduce((s, d) => s + d.valor, 0)
  const recebido = vendas.filter((v) => v.pago).reduce((s, v) => s + totaisVenda(v).receita - totaisVenda(v).taxas, 0)
  const lucroLiquido = lucroVendas - operacionais
  return {
    vendas,
    pedidos: vendas.length,
    faturamento,
    custo,
    taxas,
    envio,
    lucroVendas,
    operacionais,
    comprasFilamento,
    lucroLiquido,
    margem: faturamento > 0 ? lucroLiquido / faturamento : 0,
    ticket: vendas.length ? faturamento / vendas.length : 0,
    caixa: recebido - operacionais - comprasFilamento - envio,
  }
}

export function intervaloMes(ym: string): [string, string] {
  const [y, m] = ym.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return [`${ym}-01`, `${ym}-${String(last).padStart(2, '0')}`]
}

export function mesesAnteriores(ym: string, n: number): string[] {
  const [y, m] = ym.split('-').map(Number)
  const out: string[] = []
  for (let k = n - 1; k >= 0; k--) {
    const d = new Date(y, m - 1 - k, 1)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

export const proximoNumero = (db: DB) => db.vendas.reduce((m, v) => Math.max(m, v.numero || 0), 0) + 1

/** horas de impressão por impressora no período */
export function usoImpressoras(db: DB, inicio: string, fim: string) {
  const mapa = new Map<string, number>()
  for (const v of db.vendas) {
    if (!vendaAtiva(v) || v.data < inicio || v.data > fim) continue
    for (const i of v.itens) mapa.set(i.impressoraId || '', (mapa.get(i.impressoraId || '') ?? 0) + i.qtd * (i.horas || 0))
  }
  return mapa
}

type Antigo = { filamentoId?: string; gramas?: number; materiais?: Material[]; impressoraId?: string }
const migrarPeca = <T extends Antigo>(p: T): T => {
  if (Array.isArray(p.materiais)) return { ...p, impressoraId: p.impressoraId ?? '' }
  const { filamentoId, gramas, ...resto } = p
  return { ...(resto as T), materiais: filamentoId || gramas ? [{ filamentoId: filamentoId ?? '', gramas: gramas ?? 0 }] : [], impressoraId: p.impressoraId ?? '' }
}

/** completa campos novos e converte dados de versões anteriores */
export function normalizar(db: Partial<DB> & Record<string, unknown>, base: DB): DB {
  return {
    versao: 1,
    config: { ...base.config, ...(db.config || {}) },
    filamentos: db.filamentos ?? [],
    produtos: (db.produtos ?? []).map(migrarPeca),
    canais: db.canais ?? base.canais,
    vendas: (db.vendas ?? []).map((v) => ({ ...v, prazo: v.prazo ?? '', itens: v.itens.map(migrarPeca) })),
    despesas: db.despesas ?? [],
    impressoras: db.impressoras ?? [],
  }
}
