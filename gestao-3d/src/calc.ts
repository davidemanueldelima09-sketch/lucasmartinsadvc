import type { Canal, Config, DB, Despesa, Filamento, Venda } from './types'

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

export function custoProducao(
  cfg: Config,
  fil: Filamento | undefined,
  p: { gramas: number; horas: number; minutosTrabalho: number; extras: number },
): Custo {
  const material = ((p.gramas || 0) / 1000) * (fil?.precoKg || 0)
  const energia = (p.horas || 0) * ((cfg.impressoraWatts || 0) / 1000) * (cfg.kwhPreco || 0)
  const maquina = (p.horas || 0) * (cfg.custoHoraMaquina || 0)
  const falha = (material + energia + maquina) * ((cfg.taxaFalhaPct || 0) / 100)
  const trabalho = ((p.minutosTrabalho || 0) / 60) * (cfg.valorHoraTrabalho || 0)
  const extras = p.extras || 0
  return { material, energia, maquina, trabalho, falha, extras, total: material + energia + maquina + falha + trabalho + extras }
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
  const consumo = db.vendas
    .filter(vendaAtiva)
    .flatMap((v) => v.itens)
    .filter((i) => i.filamentoId === f.id)
    .reduce((s, i) => s + i.qtd * i.gramas, 0)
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
