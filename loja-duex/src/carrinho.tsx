import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { precoFinal, type Produto } from './api'

export interface ItemCarrinho {
  produtoId: string
  qtd: number
  cor: string
}

type Ctx = {
  itens: ItemCarrinho[]
  adicionar: (produtoId: string, qtd: number, cor: string) => void
  alterar: (i: number, qtd: number) => void
  remover: (i: number) => void
  limpar: () => void
  aberto: boolean
  abrir: (v?: boolean) => void
  linhas: (produtos: Produto[]) => { idx: number; item: ItemCarrinho; produto: Produto; total: number }[]
  ultimoAdd: number
}
const C = createContext<Ctx | null>(null)
const CHAVE = 'duex:carrinho'

export function CarrinhoProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemCarrinho[]>(() => {
    try {
      const r = JSON.parse(localStorage.getItem(CHAVE) || '[]')
      return Array.isArray(r) ? r.filter((x) => x && typeof x.produtoId === 'string' && x.qtd > 0) : []
    } catch {
      return []
    }
  })
  const [aberto, setAberto] = useState(false)
  const [ultimoAdd, setUltimoAdd] = useState(0)
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(itens))
    } catch {
      /* ignora */
    }
  }, [itens])

  const adicionar = useCallback((produtoId: string, qtd: number, cor: string) => {
    setItens((xs) => {
      const i = xs.findIndex((x) => x.produtoId === produtoId && x.cor === cor)
      if (i >= 0) return xs.map((x, j) => (j === i ? { ...x, qtd: Math.min(200, x.qtd + qtd) } : x))
      return [...xs, { produtoId, qtd, cor }]
    })
    setUltimoAdd(Date.now())
  }, [])
  const alterar = useCallback((i: number, qtd: number) => setItens((xs) => xs.map((x, j) => (j === i ? { ...x, qtd: Math.max(1, Math.min(200, qtd)) } : x))), [])
  const remover = useCallback((i: number) => setItens((xs) => xs.filter((_, j) => j !== i)), [])
  const limpar = useCallback(() => setItens([]), [])
  const abrir = useCallback((v = true) => setAberto(v), [])
  const linhas = useCallback(
    (produtos: Produto[]) =>
      itens.flatMap((item, idx) => {
        const produto = produtos.find((p) => p.id === item.produtoId)
        return produto ? [{ idx, item, produto, total: precoFinal(produto) * item.qtd }] : []
      }),
    [itens],
  )
  const v = useMemo(() => ({ itens, adicionar, alterar, remover, limpar, aberto, abrir, linhas, ultimoAdd }), [itens, adicionar, alterar, remover, limpar, aberto, abrir, linhas, ultimoAdd])
  return <C.Provider value={v}>{children}</C.Provider>
}

export const useCarrinho = () => useContext(C)!
