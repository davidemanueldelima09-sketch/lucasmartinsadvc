import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { DB } from './types'

const KEY = 'gestao3d:db'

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
    proxNumero: 1,
  }
}

function carregar(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const db = JSON.parse(raw) as DB
      const base = dbInicial()
      return { ...base, ...db, config: { ...base.config, ...db.config } }
    }
  } catch {
    /* sem armazenamento disponível */
  }
  return dbInicial()
}

type Ctx = { db: DB; update: (fn: (db: DB) => DB) => void; substituir: (db: DB) => void }
const DBContext = createContext<Ctx | null>(null)

export function DBProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(carregar)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch {
      /* ignora */
    }
  }, [db])
  const update = useCallback((fn: (db: DB) => DB) => setDb((d) => fn(d)), [])
  const substituir = useCallback((novo: DB) => setDb(novo), [])
  return <DBContext.Provider value={{ db, update, substituir }}>{children}</DBContext.Provider>
}

export function useDB() {
  const c = useContext(DBContext)
  if (!c) throw new Error('DBProvider ausente')
  return c
}

type Lista = 'filamentos' | 'produtos' | 'canais' | 'vendas' | 'despesas'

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
