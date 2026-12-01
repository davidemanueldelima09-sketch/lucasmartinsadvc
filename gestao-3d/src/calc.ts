import type { Canal, DB, Despesa, Filamento, Impressora, Insumo, Material, UsoInsumo, Venda } from './types'

export const CAT_FILAMENTO = 'Compra de filamento'
export const CAT_INSUMO = 'Compra de insumos (embalagem etc.)'
export const CATEGORIAS_DESPESA = [
  CAT_FILAMENTO,
  CAT_INSUMO,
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
  insumos: number
  extras: number
  total: number
}

export interface ParamCusto {
  materiais: Material[]
  impressoraId: string
  horas: number
  minutosTrabalho: number
  insumos: UsoInsumo[]
  extras: number
}

/** custo/hora da impressora a partir do valor pago e da vida útil */
export const custoHoraImpressora = (valorPago: number, vidaUtilHoras: number, manutencaoHora: number) =>
  (vidaUtilHoras > 0 ? (valorPago || 0) / vidaUtilHoras : 0) + (manutencaoHora || 0)

export function custoProducao(db: Pick<DB, 'config' | 'filamentos' | 'impressoras' | 'insumos'>, p: ParamCusto): Custo {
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
  const insumos = (p.insumos || []).reduce((s, u) => s + (u.qtd || 0) * (db.insumos.find((x) => x.id === u.insumoId)?.precoUnit || 0), 0)
  const extras = p.extras || 0
  return { material, energia, maquina, trabalho, falha, insumos, extras, total: material + energia + maquina + falha + trabalho + insumos + extras }
}

export const pesoTotal = (m: Material[]) => (m || []).reduce((s, x) => s + (x.gramas || 0), 0)

export function nomeMateriais(db: Pick<DB, 'filamentos'>, m: Material[]): string {
  const nomes = (m || []).map((x) => {
    const f = db.filamentos.find((y) => y.id === x.filamentoId)
    return f ? `${f.material} ${f.cor}`.trim() : ''
  }).filter(Boolean)
  return nomes.length > 2 ? `${nomes.slice(0, 2).join(', ')} +${nomes.length - 2}` : nomes.join(', ')
}

/** preço para que, depois das taxas do canal e do imposto, sobre `margemPct`% do preço como lucro */
export function precoSugerido(custo: number, margemPct: number, canal?: Pick<Canal, 'taxaPct' | 'taxaFixa'>, impostoPct = 0): number {
  const denom = 1 - (canal?.taxaPct || 0) / 100 - margemPct / 100 - impostoPct / 100
  if (denom <= 0.05) return NaN
  return (custo + (canal?.taxaFixa || 0)) / denom
}

export const vendaAtiva = (v: Venda) => v.status !== 'orcamento' && v.status !== 'cancelado'

export function totaisVenda(v: Venda) {
  const subtotal = v.itens.reduce((s, i) => s + i.qtd * i.precoUnit, 0)
  const receita = subtotal + (v.freteCobrado || 0) - (v.desconto || 0)
  const taxas = v.itens.length ? receita * ((v.taxaPct || 0) / 100) + (v.taxaFixa || 0) : 0
  const impostos = Math.max(0, receita) * ((v.impostoPct || 0) / 100)
  const custo = v.itens.reduce((s, i) => s + i.qtd * i.custoUnit, 0)
  const lucro = receita - taxas - impostos - custo - (v.custoEnvio || 0)
  return { subtotal, receita, taxas, impostos, custo, lucro, margem: receita > 0 ? lucro / receita : 0 }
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
  for (const x of db.falhas) for (const m of x.materiais) if (m.filamentoId === f.id) consumo += m.gramas || 0
  return f.estoqueInicialG + compras - consumo
}

export function estoqueInsumo(db: DB, ins: Insumo): number {
  const compras = db.despesas.filter((d) => d.insumoId === ins.id).reduce((s, d) => s + (d.qtd || 0), 0)
  let consumo = 0
  for (const v of db.vendas) {
    if (!vendaAtiva(v)) continue
    for (const i of v.itens) for (const u of i.insumos || []) if (u.insumoId === ins.id) consumo += i.qtd * (u.qtd || 0)
  }
  return ins.estoqueInicial + compras - consumo
}

/** compras de estoque (filamento/insumos) e manutenção de impressora não são despesa do mês:
 *  o custo já entra peça a peça nas vendas (preço/kg, insumos e "manutenção R$/h" da impressora) */
export const despesaOperacional = (d: Despesa) => d.categoria !== CAT_FILAMENTO && d.categoria !== CAT_INSUMO && !d.impressoraId

/** quanto de cada filamento e insumo foi usado nas vendas do período (e quanto foi comprado) */
export function consumoPeriodo(db: DB, inicio: string, fim: string) {
  const fil = new Map<string, { gramas: number; valor: number; compradoG: number; compradoR: number }>()
  const ins = new Map<string, { qtd: number; valor: number; compradoQ: number; compradoR: number }>()
  const f0 = () => ({ gramas: 0, valor: 0, compradoG: 0, compradoR: 0 })
  const i0 = () => ({ qtd: 0, valor: 0, compradoQ: 0, compradoR: 0 })
  for (const v of db.vendas) {
    if (!vendaAtiva(v) || v.data < inicio || v.data > fim) continue
    for (const it of v.itens) {
      for (const m of it.materiais || []) {
        const f = db.filamentos.find((x) => x.id === m.filamentoId)
        const e = fil.get(m.filamentoId) ?? f0()
        e.gramas += it.qtd * (m.gramas || 0)
        e.valor += ((it.qtd * (m.gramas || 0)) / 1000) * (f?.precoKg || 0)
        fil.set(m.filamentoId, e)
      }
      for (const u of it.insumos || []) {
        const x = db.insumos.find((y) => y.id === u.insumoId)
        const e = ins.get(u.insumoId) ?? i0()
        e.qtd += it.qtd * (u.qtd || 0)
        e.valor += it.qtd * (u.qtd || 0) * (x?.precoUnit || 0)
        ins.set(u.insumoId, e)
      }
    }
  }
  for (const d of db.despesas) {
    if (d.data < inicio || d.data > fim) continue
    if (d.filamentoId) {
      const e = fil.get(d.filamentoId) ?? f0()
      e.compradoG += d.gramas || 0
      e.compradoR += d.valor
      fil.set(d.filamentoId, e)
    }
    if (d.insumoId) {
      const e = ins.get(d.insumoId) ?? i0()
      e.compradoQ += d.qtd || 0
      e.compradoR += d.valor
      ins.set(d.insumoId, e)
    }
  }
  return { fil, ins }
}

/** tudo o que foi investido na loja: impressoras (valor pago) + investimentos cadastrados */
export function investimentoTotal(db: DB) {
  const impressoras = db.impressoras.filter((i) => i.valorPago > 0).map((i) => ({ id: 'imp-' + i.id, data: i.dataCompra, categoria: 'Impressora', descricao: i.nome, valor: i.valorPago, auto: true }))
  const outros = db.investimentos.map((x) => ({ ...x, auto: false }))
  const itens = [...impressoras, ...outros].sort((a, b) => (a.data || '').localeCompare(b.data || ''))
  return { itens, total: itens.reduce((s, x) => s + x.valor, 0) }
}

export function resumoPeriodo(db: DB, inicio: string, fim: string) {
  const dentro = (data: string) => data >= inicio && data <= fim
  const vendas = db.vendas.filter((v) => vendaAtiva(v) && dentro(v.data))
  const despesas = db.despesas.filter((d) => dentro(d.data))
  let faturamento = 0, custo = 0, taxas = 0, impostos = 0, envio = 0, lucroVendas = 0
  for (const v of vendas) {
    const t = totaisVenda(v)
    faturamento += t.receita
    custo += t.custo
    taxas += t.taxas
    impostos += t.impostos
    envio += v.custoEnvio || 0
    lucroVendas += t.lucro
  }
  const operacionais = despesas.filter(despesaOperacional).reduce((s, d) => s + d.valor, 0)
  const comprasFilamento = despesas.filter((d) => !despesaOperacional(d)).reduce((s, d) => s + d.valor, 0)
  const recebido = vendas.filter((v) => v.pago).reduce((s, v) => {
    const t = totaisVenda(v)
    return s + t.receita - t.taxas - t.impostos
  }, 0)
  const lucroLiquido = lucroVendas - operacionais
  return {
    vendas,
    pedidos: vendas.length,
    faturamento,
    custo,
    taxas,
    impostos,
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

type Antigo = { filamentoId?: string; gramas?: number; materiais?: Material[]; impressoraId?: string; insumos?: UsoInsumo[] }
const migrarPeca = <T extends Antigo>(p: T): T => {
  if (Array.isArray(p.materiais)) return { ...p, impressoraId: p.impressoraId ?? '', insumos: p.insumos ?? [] }
  const { filamentoId, gramas, ...resto } = p
  return { ...(resto as T), materiais: filamentoId || gramas ? [{ filamentoId: filamentoId ?? '', gramas: gramas ?? 0 }] : [], impressoraId: p.impressoraId ?? '', insumos: p.insumos ?? [] }
}

/** completa campos novos e converte dados de versões anteriores */
export const SITE_PRODUTO_VAZIO = { publicado: false, fotos: [] as string[], descricao: '', precoPromo: 0, destaque: false, cores: '', prazo: '', ordem: 0 }

export function normalizar(db: Partial<DB> & Record<string, unknown>, base: DB): DB {
  const cfg = (db.config || {}) as Partial<DB['config']>
  return {
    versao: 1,
    config: { ...base.config, ...cfg, site: { ...base.config.site, ...(cfg.site || {}) } },
    filamentos: db.filamentos ?? [],
    produtos: (db.produtos ?? []).map((p) => ({ ...migrarPeca(p), site: { ...SITE_PRODUTO_VAZIO, ...((p as { site?: object }).site || {}) } })),
    canais: db.canais ?? base.canais,
    vendas: (db.vendas ?? []).map((v) => ({ ...v, prazo: v.prazo ?? '', impostoPct: v.impostoPct ?? 0, itens: v.itens.map(migrarPeca) })),
    despesas: db.despesas ?? [],
    impressoras: (db.impressoras ?? []).map((i) => Object.assign({ valorPago: 0, dataCompra: '', vidaUtilHoras: 0, manutencaoHora: 0, intervaloManutencaoH: 0, horasIniciais: 0 }, i)),
    insumos: db.insumos ?? [],
    investimentos: db.investimentos ?? [],
    falhas: db.falhas ?? [],
  }
}

/* ---------- falhas e manutenção ---------- */

export const MOTIVOS_FALHA = ['Descolou da mesa', 'Entupiu o bico', 'Faltou filamento', 'Espaguete / soltou no meio', 'Camadas deslocadas', 'Queda de energia', 'Erro no fatiamento', 'Outro']

/** valor do filamento + energia + máquina perdido numa falha */
export function custoFalha(db: DB, f: { materiais: Material[]; impressoraId: string; horas: number }) {
  const c = custoProducao({ ...db, config: { ...db.config, taxaFalhaPct: 0 } }, { ...f, minutosTrabalho: 0, insumos: [], extras: 0 })
  return c.total
}

/** taxa de falha real: gramas perdidas ÷ gramas usadas (vendas + falhas) no período */
export function taxaFalhaReal(db: DB, inicio = '0000-01-01', fim = '9999-12-31') {
  let usadas = 0, perdidas = 0
  for (const v of db.vendas) {
    if (!vendaAtiva(v) || v.data < inicio || v.data > fim) continue
    for (const i of v.itens) usadas += i.qtd * pesoTotal(i.materiais)
  }
  for (const x of db.falhas) {
    if (x.data < inicio || x.data > fim) continue
    perdidas += pesoTotal(x.materiais)
  }
  const total = usadas + perdidas
  return { usadas, perdidas, taxa: total > 0 ? perdidas / total : 0 }
}

/** horas impressas por uma impressora (vendas + falhas + horas iniciais), desde sempre ou a partir de uma data */
export function horasImpressas(db: DB, imp: Impressora, desde = '') {
  let h = desde ? 0 : imp.horasIniciais || 0
  for (const v of db.vendas) {
    if (!vendaAtiva(v) || (desde && v.data < desde)) continue
    for (const i of v.itens) if (i.impressoraId === imp.id) h += i.qtd * (i.horas || 0)
  }
  for (const x of db.falhas) if (x.impressoraId === imp.id && (!desde || x.data >= desde)) h += x.horas || 0
  return h
}

/** situação da manutenção: horas desde a última manutenção registrada (despesa com a impressora) */
export function situacaoManutencao(db: DB, imp: Impressora) {
  const ultimas = db.despesas.filter((d) => d.impressoraId === imp.id).sort((a, b) => b.data.localeCompare(a.data))
  const ultima = ultimas[0]
  const desde = ultima ? horasImpressas(db, imp, ultima.data) : horasImpressas(db, imp)
  const intervalo = imp.intervaloManutencaoH || 0
  return {
    ultima,
    historico: ultimas,
    horasDesde: desde,
    intervalo,
    faltam: intervalo ? intervalo - desde : Infinity,
    vencida: intervalo > 0 && desde >= intervalo,
    perto: intervalo > 0 && desde >= intervalo * 0.85,
    total: horasImpressas(db, imp),
  }
}

/** horas de impressão ainda na fila (pedidos em produção), por impressora */
export function filaPorImpressora(db: DB) {
  const m = new Map<string, number>()
  for (const v of db.vendas) {
    if (v.status !== 'producao') continue
    for (const i of v.itens) m.set(i.impressoraId || '', (m.get(i.impressoraId || '') ?? 0) + i.qtd * (i.horas || 0))
  }
  return m
}
