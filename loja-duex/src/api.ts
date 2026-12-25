// Conexão com o sistema Gestão 3D (Supabase). A chave é pública: o banco só expõe a vitrine.
const URL_BASE = import.meta.env.VITE_SUPABASE_URL || 'https://fivkekfnztaaexhvorgj.supabase.co'
const CHAVE = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_MJ-YJau9CW8pcT0E-b9QuA_CZ1oJJ-i'
export const SLUG = import.meta.env.VITE_LOJA_SLUG || 'duex3d'

export interface Produto {
  id: string
  nome: string
  categoria: string
  preco: number
  precoPromo: number
  descricao: string
  fotos: string[]
  destaque: boolean
  cores: string
  prazo: string
  ordem: number
}

export interface InfoSite {
  whatsapp?: string
  instagram?: string
  cidade?: string
  titulo?: string
  subtitulo?: string
  sobre?: string
  entrega?: string
  pagamento?: string
  prazoPadrao?: string
  aviso?: string
}

export interface Vitrine {
  loja: { nome: string; site: InfoSite }
  produtos: Produto[]
}

const CACHE = 'duex:vitrine'

export function vitrineEmCache(): Vitrine | null {
  try {
    const r = localStorage.getItem(CACHE)
    return r ? (JSON.parse(r) as Vitrine) : null
  } catch {
    return null
  }
}

export async function carregarVitrine(): Promise<Vitrine> {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/g3d_vitrine`, {
    method: 'POST',
    headers: { apikey: CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_slug: SLUG }),
  })
  if (!r.ok) throw new Error('Não foi possível carregar a loja.')
  const v = (await r.json()) as Vitrine | null
  if (!v) throw new Error('Loja não encontrada.')
  v.produtos = (v.produtos || []).map((p) => ({ ...p, fotos: Array.isArray(p.fotos) ? p.fotos.filter((f) => typeof f === 'string') : [] }))
  try {
    localStorage.setItem(CACHE, JSON.stringify(v))
  } catch {
    /* sem armazenamento */
  }
  return v
}

export interface DadosPedido {
  nome: string
  whatsapp: string
  entrega: 'retirada' | 'entrega'
  endereco: string
  obs: string
}

export interface RespostaPedido {
  ok: true
  numero: number
  total: number
  itens: { descricao: string; qtd: number; precoUnit: number }[]
  whatsapp: string
}

export async function enviarPedido(cliente: DadosPedido, itens: { produtoId: string; qtd: number; cor: string }[]): Promise<RespostaPedido> {
  let r: Response
  try {
    r = await fetch(`${URL_BASE}/functions/v1/g3d-pedido-site`, {
      method: 'POST',
      headers: { apikey: CHAVE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: SLUG, cliente, itens }),
    })
  } catch {
    throw new Error('Sem conexão. Verifique sua internet e tente de novo.')
  }
  const d = await r.json().catch(() => ({}))
  if (!r.ok || !d.ok) throw new Error(d.erro || 'Não foi possível enviar o pedido. Tente de novo.')
  return d as RespostaPedido
}

/* ---------- utilidades ---------- */
export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const precoFinal = (p: Produto) => (p.precoPromo > 0 && p.precoPromo < p.preco ? p.precoPromo : p.preco)
export const temPromo = (p: Produto) => p.precoPromo > 0 && p.precoPromo < p.preco
export const descontoPct = (p: Produto) => Math.round((1 - p.precoPromo / p.preco) * 100)
export const listaCores = (p: Produto) => p.cores.split(/[,;\n]/).map((c) => c.trim()).filter(Boolean)
/** produtos com "personaliz..." no nome, categoria ou descrição aceitam um texto do cliente */
export const aceitaTexto = (p: Produto) => /personaliz/i.test(`${p.nome} ${p.categoria} ${p.descricao}`)
export const semAcento = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
export const linkProduto = (p: Produto) => `/produto/${p.id}-${slugify(p.nome)}`

export function numeroWhats(n?: string) {
  const d = (n || '').replace(/\D/g, '')
  if (d.length < 10) return ''
  return d.length <= 11 ? '55' + d : d
}
export const linkWhats = (numero: string | undefined, texto: string) => `https://wa.me/${numeroWhats(numero)}?text=${encodeURIComponent(texto)}`
export const linkInstagram = (i?: string) => {
  const u = (i || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '')
  return u ? `https://instagram.com/${u}` : ''
}

export function mascaraTel(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/* cor de referência para a bolinha ao lado do nome da cor */
const TONS: [RegExp, string][] = [
  [/dourad|ouro|gold/, '#e9a820'], [/pret/, '#1b1b1d'], [/branc/, '#f4f2ec'], [/prat|silver/, '#b9bcc2'], [/cinza|grafite/, '#74777d'],
  [/vermelh/, '#c8232c'], [/vinho|bord/, '#6d1428'], [/rosa|pink/, '#ef6fa6'], [/rox|lilas|violeta/, '#7a45b8'], [/azul claro|celeste/, '#6db8ea'],
  [/azul/, '#2257c4'], [/verde/, '#2f9250'], [/amarel/, '#f3d02f'], [/laranj/, '#ee7420'], [/marrom|madeira/, '#7b4c2b'], [/bege|nude|pele/, '#dcbd97'],
]
export const tomDaCor = (nome: string) => TONS.find(([r]) => r.test(semAcento(nome)))?.[1] ?? ''
