import { useEffect, useRef, useState } from 'react'
import { useDB } from './store'
import { ContaCtx } from './conta'
import type { AcoesConta } from './Acesso'
import Clientes from './pages/Clientes'
import Painel from './pages/Painel'
import Vendas from './pages/Vendas'
import Produtos from './pages/Produtos'
import Estoque from './pages/Estoque'
import Calculadora from './pages/Calculadora'
import Investimentos from './pages/Investimentos'
import Producao from './pages/Producao'
import Guia from './pages/Guia'
import LojaVirtual from './pages/LojaVirtual'
import Despesas from './pages/Despesas'
import Config from './pages/Config'

const PAGINAS = [
  { id: 'painel', nome: 'Painel', icone: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z', C: Painel },
  { id: 'vendas', nome: 'Vendas', icone: 'M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5.2 5H21l-2 8H7.2L5.2 5zM5.2 5 4.4 2H1', C: Vendas },
  { id: 'producao', nome: 'Produção', icone: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z', C: Producao },
  { id: 'calculadora', nome: 'Calculadora', icone: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM7 5h10v4H7zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01', C: Calculadora },
  { id: 'clientes', nome: 'Clientes', icone: 'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1.5a3.5 3.5 0 0 0-2.6-3.4M15.5 4.1a3.5 3.5 0 0 1 0 6.8', C: Clientes },
  { id: 'produtos', nome: 'Produtos', icone: 'M12 2 3 7v10l9 5 9-5V7zm0 0v20M3 7l9 5 9-5', C: Produtos },
  { id: 'estoque', nome: 'Estoque', icone: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', C: Estoque },
  { id: 'despesas', nome: 'Despesas', icone: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5', C: Despesas },
  { id: 'investimentos', nome: 'Investimentos', icone: 'M3 20h18M5 20V10l7-6 7 6v10M9 20v-6h6v6', C: Investimentos },
  { id: 'loja', nome: 'Loja virtual', icone: 'M3 9l1.5-5h15L21 9M3 9h18M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 12v8h14v-8M10 20v-5h4v5', C: LojaVirtual },
  { id: 'guia', nome: 'Guia', icone: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01', C: Guia },
  { id: 'config', nome: 'Ajustes', icone: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15l1.6 1-2 3.4-1.8-.7a7 7 0 0 1-2.2 1.3L14.7 22h-4l-.3-2a7 7 0 0 1-2.2-1.3l-1.8.7-2-3.4 1.6-1a7 7 0 0 1 0-2.6l-1.6-1 2-3.4 1.8.7A7 7 0 0 1 10.4 4l.3-2h4l.3 2a7 7 0 0 1 2.2 1.3l1.8-.7 2 3.4-1.6 1a7 7 0 0 1 0 2.6z', C: Config },
] as const

type PagId = (typeof PAGINAS)[number]['id']
/** no celular, só estas ficam na barra; o resto vai em "Mais" */
const PRINCIPAIS: string[] = ['painel', 'vendas', 'producao', 'calculadora']

function lerHash(): PagId {
  let h = location.hash.replace('#', '').split('?')[0]
  if (h === 'filamentos') h = 'estoque'
  return (PAGINAS.find((p) => p.id === h)?.id ?? 'painel') as PagId
}

export default function App({ conta }: { conta: AcoesConta }) {
  const { db, sync, modo } = useDB()
  const [pag, setPag] = useState<PagId>(lerHash)
  const [mais, setMais] = useState(false)
  useEffect(() => {
    const f = () => {
      setPag(lerHash())
      setMais(false)
    }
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
          <img className="marca-logo" src="./logo.svg" alt="" />
          <span className="marca-nome">{db.config.nomeLoja}</span>
        </div>
        <ul>
          {PAGINAS.map((p) => (
            <li key={p.id} className={PRINCIPAIS.includes(p.id) ? 'principal' : 'secundaria'}>
              <a href={'#' + p.id} className={p.id === pag ? 'ativo' : ''} aria-current={p.id === pag ? 'page' : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d={p.icone} />
                </svg>
                <span>{p.nome}</span>
              </a>
            </li>
          ))}
          <li className="so-celular">
            <button className={'nav-mais' + (!PRINCIPAIS.includes(pag) ? ' ativo' : '')} onClick={() => setMais(true)} aria-haspopup="dialog">
              <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" /></svg>
              <span>{!PRINCIPAIS.includes(pag) ? PAGINAS.find((p) => p.id === pag)!.nome : 'Mais'}</span>
            </button>
          </li>
        </ul>
        <StatusSync estado={sync.estado} pendentes={sync.pendentes} nuvem={modo.tipo === 'nuvem'} />
      </nav>
      <main className="conteudo">
        <Atual />
      </main>
      <AvisoPedidosSite />
      {mais && (
        <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && setMais(false)}>
          <div className="folha-mais" role="dialog" aria-label="Mais telas">
            {PAGINAS.filter((p) => !PRINCIPAIS.includes(p.id)).map((p) => (
              <a key={p.id} href={'#' + p.id} className={p.id === pag ? 'ativo' : ''} onClick={() => setMais(false)}>
                <svg viewBox="0 0 24 24" aria-hidden><path d={p.icone} /></svg>
                <span>{p.nome}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
    </ContaCtx.Provider>
  )
}

/** aviso na tela quando chega pedido do site enquanto o sistema está aberto */
function AvisoPedidosSite() {
  const { db, modo } = useDB()
  const chave = 'g3d:site-vistos:' + (modo.tipo === 'nuvem' ? modo.lojaId : 'local')
  const [novos, setNovos] = useState<{ id: string; numero: number; cliente: string }[]>([])
  const iniciado = useRef(false)
  useEffect(() => {
    const doSite = db.vendas.filter((v) => v.origem === 'site')
    let vistos: string[] = []
    try { vistos = JSON.parse(localStorage.getItem(chave) || '[]') } catch { /* ignora */ }
    const conhecidos = new Set(vistos)
    if (!iniciado.current) {
      iniciado.current = true
      // primeira carga: só avisa dos que chegaram nas últimas 12 h e ainda não foram vistos
      const recente = Date.now() - 12 * 3600000
      const pendentes = doSite.filter((v) => !conhecidos.has(v.id) && v.status === 'orcamento' && Date.parse(v.criadoEm || '') > recente)
      setNovos(pendentes.map((v) => ({ id: v.id, numero: v.numero, cliente: v.cliente })))
      for (const v of doSite) if (!pendentes.includes(v)) conhecidos.add(v.id)
    } else {
      const chegaram = doSite.filter((v) => !conhecidos.has(v.id) && !novos.some((n) => n.id === v.id))
      if (chegaram.length) setNovos((n) => [...n, ...chegaram.map((v) => ({ id: v.id, numero: v.numero, cliente: v.cliente }))])
    }
    try { localStorage.setItem(chave, JSON.stringify([...conhecidos].slice(-500))) } catch { /* ignora */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.vendas, chave])
  const dispensar = (id: string) => {
    setNovos((n) => n.filter((x) => x.id !== id))
    try {
      const v = JSON.parse(localStorage.getItem(chave) || '[]') as string[]
      localStorage.setItem(chave, JSON.stringify([...v, id].slice(-500)))
    } catch { /* ignora */ }
  }
  if (!novos.length) return null
  return (
    <div className="toasts" role="status" aria-live="polite">
      {novos.slice(-3).map((n) => (
        <div key={n.id} className="toast">
          <span className="toast-icone" aria-hidden>🛒</span>
          <div><strong>Novo pedido #{n.numero} pelo site</strong><small className="bloco">{n.cliente}</small></div>
          <a className="btn mini primario" href={'#vendas?q=' + n.numero} onClick={() => dispensar(n.id)}>Ver</a>
          <button className="btn-icone" aria-label="Dispensar" onClick={() => dispensar(n.id)}>✕</button>
        </div>
      ))}
    </div>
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
