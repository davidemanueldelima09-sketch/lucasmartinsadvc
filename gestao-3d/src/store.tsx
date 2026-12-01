import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { DB } from './types'
import { normalizar } from './calc'
import { supabase } from './supabase'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const hoje = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function dbInicial(): DB {
  return {
    versao: 1,
    config: {
      nomeLoja: 'Minha Loja 3D',
      kwhPreco: 0.95,
      impressoraWatts: 150,
      custoHoraMaquina: 1.5,
      valorHoraTrabalho: 25,
      taxaFalhaPct: 10,
      margemPadraoPct: 40,
      metaFaturamento: 0,
      metaLucro: 0,
      impostoPct: 0,
      site: { whatsapp: '', instagram: '', cidade: '', emailNotificacao: '', titulo: '', subtitulo: '', sobre: '', entrega: '', pagamento: '', prazoPadrao: '', aviso: '' },
    },
    filamentos: [],
    produtos: [],
    canais: [
      { id: uid(), nome: 'Balcão / WhatsApp', taxaPct: 0, taxaFixa: 0 },
      { id: uid(), nome: 'Instagram (Pix)', taxaPct: 0, taxaFixa: 0 },
      { id: uid(), nome: 'Cartão (maquininha)', taxaPct: 4, taxaFixa: 0 },
      { id: uid(), nome: 'Shopee', taxaPct: 20, taxaFixa: 4 },
      { id: uid(), nome: 'Mercado Livre', taxaPct: 14, taxaFixa: 6.75 },
    ],
    vendas: [],
    despesas: [],
    impressoras: [],
    insumos: [],
    investimentos: [],
    falhas: [],
  }
}

/* ---------- armazenamento local ---------- */
const lerJSON = <T,>(k: string): T | null => {
  try {
    const r = localStorage.getItem(k)
    return r ? (JSON.parse(r) as T) : null
  } catch {
    return null
  }
}
const gravarJSON = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* sem armazenamento */
  }
}
export const CHAVE_LOCAL = 'gestao3d:db'
export const lerDBLocal = (): DB | null => {
  const d = lerJSON<DB>(CHAVE_LOCAL)
  return d ? normalizar(d as never, dbInicial()) : null
}
export const temDadosLocais = (d: DB | null) =>
  !!d && (d.vendas.length > 0 || d.produtos.length > 0 || d.filamentos.length > 0 || d.despesas.length > 0)

/* ---------- coleções sincronizadas ---------- */
export const COLECOES = ['filamentos', 'produtos', 'canais', 'vendas', 'despesas', 'impressoras', 'insumos', 'investimentos', 'falhas'] as const
type Colecao = (typeof COLECOES)[number]
type Op = { colecao: Colecao | 'config'; id: string; dados: unknown | null } // dados null = apagar
const chaveOp = (o: { colecao: string; id: string }) => `${o.colecao}/${o.id}`

function diferencas(antes: DB, depois: DB): Op[] {
  const ops: Op[] = []
  if (antes.config !== depois.config) ops.push({ colecao: 'config', id: 'config', dados: depois.config })
  for (const c of COLECOES) {
    const a = antes[c] as { id: string }[]
    const b = depois[c] as { id: string }[]
    if (a === b) continue
    const mapaA = new Map(a.map((x) => [x.id, x]))
    const idsB = new Set<string>()
    for (const x of b) {
      idsB.add(x.id)
      if (mapaA.get(x.id) !== x) ops.push({ colecao: c, id: x.id, dados: x })
    }
    for (const x of a) if (!idsB.has(x.id)) ops.push({ colecao: c, id: x.id, dados: null })
  }
  return ops
}

function todasOps(db: DB): Op[] {
  return [
    { colecao: 'config', id: 'config', dados: db.config },
    ...COLECOES.flatMap((c) => (db[c] as { id: string }[]).map((x) => ({ colecao: c, id: x.id, dados: x }))),
  ]
}

type Linha = { colecao: string; id: string; dados: unknown }
function montarDB(linhas: Linha[]): DB {
  const base = dbInicial()
  const parcial: Record<string, unknown> = { config: base.config }
  for (const c of COLECOES) parcial[c] = []
  for (const l of linhas) {
    if (l.colecao === 'config') parcial.config = { ...base.config, ...(l.dados as object) }
    else if ((COLECOES as readonly string[]).includes(l.colecao)) (parcial[l.colecao] as unknown[]).push(l.dados)
  }
  return normalizar(parcial as never, { ...base, canais: [] })
}

function aplicarLinha(db: DB, colecao: string, id: string, dados: unknown | null): DB {
  if (colecao === 'config') return dados ? { ...db, config: { ...db.config, ...(dados as object) } } : db
  if (!(COLECOES as readonly string[]).includes(colecao)) return db
  const c = colecao as Colecao
  const arr = db[c] as { id: string }[]
  if (dados === null) return { ...db, [c]: arr.filter((x) => x.id !== id) }
  const item = normalizar({ [c]: [dados] } as never, { ...dbInicial(), canais: [] })[c][0] as { id: string }
  const existe = arr.some((x) => x.id === id)
  return { ...db, [c]: existe ? arr.map((x) => (x.id === id ? item : x)) : [...arr, item] }
}

/** envia o banco inteiro para uma loja na nuvem (usado ao criar a loja ou importar dados) */
export async function enviarTudo(lojaId: string, db: DB) {
  const linhas = todasOps(db).map((o) => ({ loja_id: lojaId, colecao: o.colecao, id: o.id, dados: o.dados }))
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await supabase.from('g3d_registros').upsert(linhas.slice(i, i + 500))
    if (error) throw error
  }
}

/* ---------- contexto ---------- */
export type Modo = { tipo: 'local' } | { tipo: 'nuvem'; lojaId: string; lojaNome: string; userId: string; email: string; dono: boolean }
export type EstadoSync = 'local' | 'carregando' | 'ok' | 'salvando' | 'offline' | 'erro'

type Ctx = {
  db: DB
  update: (fn: (db: DB) => DB) => void
  substituir: (db: DB) => void
  modo: Modo
  sync: { estado: EstadoSync; pendentes: number; erro?: string }
}
const DBContext = createContext<Ctx | null>(null)

export function DBProvider({ modo, children }: { modo: Modo; children: ReactNode }) {
  const nuvem = modo.tipo === 'nuvem' ? modo : null
  const lojaId = nuvem?.lojaId
  const chaveCache = lojaId ? `gestao3d:nuvem:${lojaId}` : CHAVE_LOCAL
  const chavePend = `gestao3d:pend:${lojaId}`

  const [db, setDb] = useState<DB>(() => {
    const c = lerJSON<DB>(chaveCache)
    return c ? normalizar(c as never, dbInicial()) : lojaId ? { ...dbInicial(), canais: [] } : dbInicial()
  })
  const dbRef = useRef(db)
  const pend = useRef(new Map<string, Op & { seq: number }>(lojaId ? (lerJSON<[string, Op & { seq: number }][]>(chavePend) ?? []) : []))
  const seq = useRef(0)
  const [sync, setSync] = useState<Ctx['sync']>({ estado: lojaId ? 'carregando' : 'local', pendentes: pend.current.size })
  const timer = useRef<number | undefined>(undefined)
  const enviando = useRef(false)
  const tentativas = useRef(0)

  const definir = useCallback(
    (novo: DB) => {
      dbRef.current = novo
      setDb(novo)
      gravarJSON(chaveCache, novo)
    },
    [chaveCache],
  )

  const salvarPend = useCallback(() => {
    gravarJSON(chavePend, [...pend.current.entries()])
  }, [chavePend])

  const enviar = useCallback(async () => {
    if (!lojaId || enviando.current) return
    if (pend.current.size === 0) {
      setSync({ estado: 'ok', pendentes: 0 })
      return
    }
    if (!navigator.onLine) {
      setSync({ estado: 'offline', pendentes: pend.current.size })
      return
    }
    enviando.current = true
    setSync({ estado: 'salvando', pendentes: pend.current.size })
    const lote = [...pend.current.values()]
    try {
      const ups = lote.filter((o) => o.dados !== null).map((o) => ({ loja_id: lojaId, colecao: o.colecao, id: o.id, dados: o.dados }))
      for (let i = 0; i < ups.length; i += 500) {
        const { error } = await supabase.from('g3d_registros').upsert(ups.slice(i, i + 500))
        if (error) throw error
      }
      const dels = new Map<string, string[]>()
      for (const o of lote) if (o.dados === null) dels.set(o.colecao, [...(dels.get(o.colecao) ?? []), o.id])
      for (const [colecao, ids] of dels) {
        for (let i = 0; i < ids.length; i += 200) {
          const { error } = await supabase.from('g3d_registros').delete().eq('loja_id', lojaId).eq('colecao', colecao).in('id', ids.slice(i, i + 200))
          if (error) throw error
        }
      }
      // remove só o que não mudou de novo enquanto enviava
      for (const o of lote) {
        const k = chaveOp(o)
        if (pend.current.get(k)?.seq === o.seq) pend.current.delete(k)
      }
      salvarPend()
      tentativas.current = 0
      enviando.current = false
      if (pend.current.size) return void enviar()
      setSync({ estado: 'ok', pendentes: 0 })
    } catch (e) {
      enviando.current = false
      tentativas.current++
      const offline = !navigator.onLine
      setSync({ estado: offline ? 'offline' : 'erro', pendentes: pend.current.size, erro: (e as Error).message })
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => void enviar(), Math.min(60000, 3000 * 2 ** Math.min(tentativas.current, 5)))
    }
  }, [lojaId, salvarPend])

  const agendar = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void enviar(), 400)
  }, [enviar])

  const update = useCallback(
    (fn: (db: DB) => DB) => {
      const antes = dbRef.current
      const depois = fn(antes)
      if (depois === antes) return
      definir(depois)
      if (!lojaId) return
      const ops = diferencas(antes, depois)
      if (!ops.length) return
      for (const o of ops) pend.current.set(chaveOp(o), { ...o, seq: ++seq.current })
      salvarPend()
      setSync((s) => ({ ...s, pendentes: pend.current.size }))
      agendar()
    },
    [definir, lojaId, salvarPend, agendar],
  )

  const substituir = useCallback((novo: DB) => update(() => normalizar(novo as never, dbInicial())), [update])

  // carga inicial + tempo real
  useEffect(() => {
    if (!lojaId) return
    let ativo = true
    let inscrito = false
    const carregar = async () => {
      const linhas: Linha[] = []
      for (let de = 0; ; de += 1000) {
        const { data, error } = await supabase.from('g3d_registros').select('colecao,id,dados').eq('loja_id', lojaId).range(de, de + 999)
        if (error) throw error
        linhas.push(...(data as Linha[]))
        if (!data || data.length < 1000) break
      }
      if (!ativo) return
      let novo = montarDB(linhas)
      for (const o of pend.current.values()) novo = aplicarLinha(novo, o.colecao, o.id, o.dados)
      definir(novo)
      enviar()
    }
    carregar().catch((e) => ativo && setSync({ estado: navigator.onLine ? 'erro' : 'offline', pendentes: pend.current.size, erro: (e as Error).message }))

    const canal = supabase
      .channel('g3d:' + lojaId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'g3d_registros', filter: `loja_id=eq.${lojaId}` }, (p) => {
        const reg = (p.eventType === 'DELETE' ? p.old : p.new) as { loja_id?: string; colecao?: string; id?: string; dados?: unknown }
        if (!reg?.colecao || !reg.id || (reg.loja_id && reg.loja_id !== lojaId)) return
        if (pend.current.has(chaveOp(reg as { colecao: string; id: string }))) return // mudança local mais nova ainda não enviada
        definir(aplicarLinha(dbRef.current, reg.colecao, reg.id, p.eventType === 'DELETE' ? null : reg.dados))
      })
      .subscribe((status) => {
        // ao reconectar, recarrega para pegar o que mudou enquanto estava desconectado
        if (status !== 'SUBSCRIBED') return
        if (inscrito && ativo) carregar().catch(() => {})
        inscrito = true
      })

    const online = () => enviar()
    const visivel = () => document.visibilityState === 'visible' && carregar().catch(() => {})
    window.addEventListener('online', online)
    document.addEventListener('visibilitychange', visivel)
    return () => {
      ativo = false
      supabase.removeChannel(canal)
      window.removeEventListener('online', online)
      document.removeEventListener('visibilitychange', visivel)
      window.clearTimeout(timer.current)
    }
  }, [lojaId, definir, enviar])

  // modo local: grava a cada mudança
  useEffect(() => {
    if (!lojaId) gravarJSON(CHAVE_LOCAL, db)
  }, [db, lojaId])

  // avisa antes de fechar com alterações não enviadas
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => {
      if (lojaId && pend.current.size && navigator.onLine) e.preventDefault()
    }
    window.addEventListener('beforeunload', f)
    return () => window.removeEventListener('beforeunload', f)
  }, [lojaId])

  return <DBContext.Provider value={{ db, update, substituir, modo, sync }}>{children}</DBContext.Provider>
}

export function useDB() {
  const c = useContext(DBContext)
  if (!c) throw new Error('DBProvider ausente')
  return c
}

type Lista = (typeof COLECOES)[number]

/** salva (cria ou substitui pelo id) um registro numa lista */
export function salvar<K extends Lista>(db: DB, lista: K, item: DB[K][number]): DB {
  const arr = db[lista] as { id: string }[]
  const existe = arr.some((x) => x.id === (item as { id: string }).id)
  const novo = existe ? arr.map((x) => (x.id === (item as { id: string }).id ? item : x)) : [...arr, item]
  return { ...db, [lista]: novo }
}

export function remover(db: DB, lista: Lista, id: string): DB {
  return { ...db, [lista]: (db[lista] as { id: string }[]).filter((x) => x.id !== id) }
}
