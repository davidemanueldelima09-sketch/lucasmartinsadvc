import { supabase } from './supabase'

const BUCKET = 'g3d-fotos'

/** reduz a foto (máx. 1600 px, WebP) para o site carregar rápido */
async function comprimir(arq: File): Promise<Blob> {
  const bmp = await createImageBitmap(arq)
  const max = 1600
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.85))
  if (blob) return blob
  return await new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível ler a imagem'))), 'image/jpeg', 0.88))
}

export async function enviarFoto(lojaId: string, produtoId: string, arq: File): Promise<string> {
  if (!arq.type.startsWith('image/')) throw new Error(`"${arq.name}" não é uma imagem.`)
  const blob = await comprimir(arq)
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const caminho = `${lojaId}/${produtoId}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false })
  if (error) throw new Error('Falha ao enviar a foto: ' + error.message)
  return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl
}

export async function apagarFoto(url: string) {
  const i = url.indexOf(`/${BUCKET}/`)
  if (i < 0) return
  await supabase.storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + BUCKET.length + 2))])
}

/** versão menor da foto para listas (usa o redimensionamento do Supabase quando disponível) */
export const miniatura = (url: string) => url
