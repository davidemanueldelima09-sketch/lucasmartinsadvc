// Conversa com a função de administração (g3d-admin-site). A senha é conferida no servidor.
import { FUNCAO_PERSO } from '../api'
const URL_BASE = import.meta.env.VITE_SUPABASE_URL || 'https://fivkekfnztaaexhvorgj.supabase.co'
const CHAVE = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_MJ-YJau9CW8pcT0E-b9QuA_CZ1oJJ-i'
const FUNCAO = `${URL_BASE}/functions/v1/g3d-admin-site`
const CHAVE_PASSE = 'duex:admin-passe'

export const lerPasse = () => {
  try { return localStorage.getItem(CHAVE_PASSE) || '' } catch { return '' }
}
export const gravarPasse = (p: string) => {
  try { if (p) localStorage.setItem(CHAVE_PASSE, p); else localStorage.removeItem(CHAVE_PASSE) } catch { /* ignora */ }
}

export class SessaoExpirada extends Error {}

export async function chamar<T = Record<string, unknown>>(acao: string, dados: Record<string, unknown> = {}, funcao = FUNCAO): Promise<T> {
  let r: Response
  try {
    r = await fetch(funcao, {
      method: 'POST',
      headers: { apikey: CHAVE, 'Content-Type': 'application/json', 'x-admin-token': lerPasse() },
      body: JSON.stringify({ acao, ...dados }),
    })
  } catch {
    throw new Error('Sem conexão com a internet.')
  }
  const d = await r.json().catch(() => ({}))
  if (d.sair) { gravarPasse(''); throw new SessaoExpirada(d.erro || 'Entre de novo.') }
  if (!r.ok || !d.ok) throw new Error(d.erro || 'Algo deu errado. Tente de novo.')
  return d as T
}

export interface SiteProduto { publicado: boolean; fotos: string[]; descricao: string; precoPromo: number; destaque: boolean; cores: string; prazo: string; ordem: number }
export interface ProdutoAdmin { id: string; nome: string; categoria: string; preco: number; site: SiteProduto }
export interface PedidoAdmin {
  id: string; numero: number; data: string; criadoEm: string; cliente: string; contato: string; status: string; pago: boolean
  obs: string; origem: string; canal: string; itens: { descricao: string; qtd: number; precoUnit: number }[]; freteCobrado: number; desconto: number; prazo: string
}
export type SiteConfig = Record<string, string>
export interface Dados { nomeLoja: string; site: SiteConfig; produtos: ProdutoAdmin[]; vendas: PedidoAdmin[] }

/** reduz a foto (máx. 1600 px, WebP) e envia direto para o armazenamento com uma URL assinada pelo servidor */
export async function enviarFoto(produtoId: string, arq: File): Promise<string> {
  if (!arq.type.startsWith('image/')) throw new Error(`"${arq.name}" não é uma imagem.`)
  const bmp = await createImageBitmap(arq)
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  let blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.85))
  if (!blob || blob.type !== 'image/webp') blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.88))
  if (!blob) throw new Error('Não foi possível ler a imagem.')
  const { url, publica } = await chamar<{ url: string; publica: string }>('urlFoto', { produtoId, tipo: blob.type })
  const fd = new FormData()
  fd.append('cacheControl', '31536000')
  fd.append('', blob)
  const r = await fetch(url, { method: 'PUT', body: fd, headers: { 'x-upsert': 'false' } })
  if (!r.ok) throw new Error('Falha ao enviar a foto.')
  return publica
}

export interface Personalizado {
  id: string; numero: number; criado_em: string; status: string; valor: number | null; nome: string; whatsapp: string; cpf: string
  cep: string; rua: string; bairro: string; cidade: string; produto: string; quantidade: number; detalhes: string; fotos_produto: string[]; fotos_exemplo: string[]
}
export const chamarPerso = <T,>(acao: string, dados: Record<string, unknown> = {}) => chamar<T>(acao, dados, FUNCAO_PERSO)
