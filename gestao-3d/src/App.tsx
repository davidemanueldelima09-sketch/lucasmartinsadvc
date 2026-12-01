import { useEffect, useState } from 'react'
import { useDB } from './store'
import { ContaCtx } from './conta'
import type { AcoesConta } from './Acesso'
import Clientes from './pages/Clientes'
import Painel from './pages/Painel'
import Vendas from './pages/Vendas'
import Produtos from './pages/Produtos'
import Filamentos from './pages/Filamentos'
import Despesas from './pages/Despesas'
import Config from './pages/Config'

const PAGINAS = [
  { id: 'painel', nome: 'Painel', icone: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z', C: Painel },
  { id: 'vendas', nome: 'Vendas', icone: 'M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5.2 5H21l-2 8H7.2L5.2 5zM5.2 5 4.4 2H1', C: Vendas },
  { id: 'clientes', nome: 'Clientes', icone: 'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1.5a3.5 3.5 0 0 0-2.6-3.4M15.5 4.1a3.5 3.5 0 0 1 0 6.8', C: Clientes },
  { id: 'produtos', nome: 'Produtos', icone: 'M12 2 3 7v10l9 5 9-5V7zm0 0v20M3 7l9 5 9-5', C: Produtos },
  { id: 'filamentos', nome: 'Filamentos', icone: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', C: Filamentos },
  { id: 'despesas', nome: 'Despesas', icone: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5', C: Despesas },
  { id: 'config', nome: 'Ajustes', icone: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15l1.6 1-2 3.4-1.8-.7a7 7 0 0 1-2.2 1.3L14.7 22h-4l-.3-2a7 7 0 0 1-2.2-1.3l-1.8.7-2-3.4 1.6-1a7 7 0 0 1 0-2.6l-1.6-1 2-3.4 1.8.7A7 7 0 0 1 10.4 4l.3-2h4l.3 2a7 7 0 0 1 2.2 1.3l1.8-.7 2 3.4-1.6 1a7 7 0 0 1 0 2.6z', C: Config },
] as const

type PagId = (typeof PAGINAS)[number]['id']

function lerHash(): PagId {
  const h = location.hash.replace('#', '').split('?')[0]
  return (PAGINAS.find((p) => p.id === h)?.id ?? 'painel') as PagId
}

export default function App({ conta }: { conta: AcoesConta }) {
  const { db, sync, modo } = useDB()
  const [pag, setPag] = useState<PagId>(lerHash)
  useEffect(() => {
    const f = () => setPag(lerHash())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  useEffect(() => {
    document.title = `${PAGINAS.find((p) => p.id === pag)?.nome} · ${db.config.nomeLoja}`
    window.scrollTo(0, 0)
  }, [pag, db.config.nomeLoja])

  const Atual = PAGINAS.find((p) => p.id === pag)!.C
  return (
    <ContaCtx.Provider value={conta}>
    <div className="app">
      <nav className="nav">
        <div className="marca">
          <span className="marca-logo" aria-hidden>
            <svg viewBox="0 0 32 32"><path d="M9 22h14M11 18h10M13 14h6M15 10h2" /></svg>
          </span>
          <span className="marca-nome">{db.config.nomeLoja}</span>
        </div>
        <ul>
          {PAGINAS.map((p) => (
            <li key={p.id}>
              <a href={'#' + p.id} className={p.id === pag ? 'ativo' : ''} aria-current={p.id === pag ? 'page' : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d={p.icone} />
                </svg>
                <span>{p.nome}</span>
              </a>
            </li>
          ))}
        </ul>
        <StatusSync estado={sync.estado} pendentes={sync.pendentes} nuvem={modo.tipo === 'nuvem'} />
      </nav>
      <main className="conteudo">
        <Atual />
      </main>
    </div>
    </ContaCtx.Provider>
  )
}

function StatusSync({ estado, pendentes, nuvem }: { estado: string; pendentes: number; nuvem: boolean }) {
  const txt: Record<string, string> = {
    local: 'Só neste aparelho',
    carregando: 'Carregando…',
    ok: 'Salvo na nuvem',
    salvando: 'Salvando…',
    offline: `Sem internet · ${pendentes} pendente${pendentes === 1 ? '' : 's'}`,
    erro: `Erro ao salvar · tentando de novo`,
  }
  return (
    <a href="#config" className={'sync sync-' + estado} title={nuvem ? 'Sincronização' : 'Ative a nuvem em Ajustes'}>
      <i aria-hidden /> <span>{txt[estado]}</span>
    </a>
  )
}
