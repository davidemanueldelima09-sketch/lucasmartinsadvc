import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react'
import { carregarVitrine, vitrineEmCache, type Vitrine } from './api'
import { Nav, Rodape, AvisoTopo, BarraPedido } from './componentes'
import Inicio from './paginas/Inicio'
import PaginaProduto from './paginas/Produto'
import Catalogo from './paginas/Catalogo'
import Personalizar from './paginas/Personalizar'
import PedidoPersonalizado from './paginas/PedidoPersonalizado'
import Pedido from './paginas/Pedido'

const Admin = lazy(() => import('./admin/Admin'))

type Estado = { vitrine: Vitrine | null; erro: string; carregando: boolean; recarregar: () => void }
const VitrineCtx = createContext<Estado>({ vitrine: null, erro: '', carregando: true, recarregar: () => {} })
export const useVitrine = () => useContext(VitrineCtx)

/* ---------- navegação sem recarregar a página ---------- */
const NavCtx = createContext<(to: string) => void>(() => {})
export const useNavegar = () => useContext(NavCtx)

export default function App() {
  const [rota, setRota] = useState(() => {
    // endereço antigo do catálogo
    if (location.pathname === '/' && location.hash === '#catalogo') history.replaceState(null, '', '/catalogo')
    return location.pathname
  })
  const [vitrine, setVitrine] = useState<Vitrine | null>(vitrineEmCache)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)

  const recarregar = useCallback(() => {
    setCarregando(true)
    carregarVitrine()
      .then((v) => { setVitrine(v); setErro('') })
      .catch((e) => setErro((e as Error).message))
      .finally(() => setCarregando(false))
  }, [])
  useEffect(() => {
    recarregar()
    // atualiza o catálogo quando a pessoa volta para a aba
    const f = () => document.visibilityState === 'visible' && recarregar()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [recarregar])

  const navegar = useCallback((to: string) => {
    const [destino, ancora] = to.split('#')
    // o endereço pode levar dados (?texto=...&cor=...): a rota é só a parte antes do "?"
    const caminho = destino.split('?')[0]
    if (caminho && caminho !== location.pathname) {
      history.pushState(null, '', to)
      setRota(caminho)
      if (!ancora) window.scrollTo({ top: 0 })
    } else if (!caminho) history.replaceState(null, '', location.pathname + '#' + ancora)
    if (ancora) requestAnimationFrame(() => setTimeout(() => document.getElementById(ancora)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30))
  }, [])

  useEffect(() => {
    const f = () => setRota(location.pathname)
    window.addEventListener('popstate', f)
    // links internos (<a href="/...">) navegam sem recarregar
    const clique = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a')
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return
      const href = a.getAttribute('href') || ''
      if (href.startsWith('/') && !href.startsWith('//')) {
        e.preventDefault()
        navegar(href)
      } else if (href.startsWith('#')) {
        e.preventDefault()
        navegar(href)
      }
    }
    document.addEventListener('click', clique)
    if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 400)
    return () => {
      window.removeEventListener('popstate', f)
      document.removeEventListener('click', clique)
    }
  }, [navegar])

  // área da loja: tela própria, sem menu nem rodapé do site
  if (rota === '/admin' || rota.startsWith('/admin/'))
    return (
      <Suspense fallback={<div style={{ minHeight: '100svh', background: '#000' }} />}>
        <Admin />
      </Suspense>
    )

  const idProduto = rota.startsWith('/produto/') ? rota.slice(9).split('-')[0] : ''
  const caminho = rota.replace(/\/+$/, '') || '/'
  const pagina = idProduto ? <PaginaProduto key={idProduto} id={idProduto} />
    : caminho === '/' ? <Inicio />
    : caminho === '/catalogo' ? <Catalogo />
    : caminho === '/personalizar' ? <Personalizar />
    : caminho === '/pedidos-personalizados' ? <PedidoPersonalizado />
    : caminho === '/pedido' ? <Pedido />
    : <NaoAchou />

  return (
    <VitrineCtx.Provider value={{ vitrine, erro, carregando, recarregar }}>
      <NavCtx.Provider value={navegar}>
        <a href="#conteudo" className="pular">Ir para o conteúdo</a>
        <AvisoTopo />
        <Nav rota={caminho} />
        <main id="conteudo" tabIndex={-1}>{pagina}</main>
        <Rodape />
        {!caminho.startsWith('/pedido') && <BarraPedido />}
      </NavCtx.Provider>
    </VitrineCtx.Provider>
  )
}

function NaoAchou() {
  useEffect(() => { document.title = 'Página não encontrada | Duex 3D Store' }, [])
  return (
    <div className="pagina vazio">
      <h1>Essa página não existe</h1>
      <p>O endereço pode ter mudado. O catálogo continua no lugar.</p>
      <a className="btn ouro" href="/catalogo">Ver catálogo</a>
    </div>
  )
}
