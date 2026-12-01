import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react'
import { carregarVitrine, vitrineEmCache, type Vitrine } from './api'
import { Nav, Rodape, AvisoTopo, BotaoWhats, Intro, BarraCarrinho } from './componentes'
import { CarrinhoGaveta } from './Checkout'
import Inicio from './paginas/Inicio'
import PaginaProduto from './paginas/Produto'

const Admin = lazy(() => import('./admin/Admin'))

type Estado = { vitrine: Vitrine | null; erro: string; carregando: boolean; recarregar: () => void }
const VitrineCtx = createContext<Estado>({ vitrine: null, erro: '', carregando: true, recarregar: () => {} })
export const useVitrine = () => useContext(VitrineCtx)

/* ---------- navegação sem recarregar a página ---------- */
const NavCtx = createContext<(to: string) => void>(() => {})
export const useNavegar = () => useContext(NavCtx)

export default function App() {
  const [rota, setRota] = useState(() => location.pathname)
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
    const [caminho, ancora] = to.split('#')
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

  return (
    <VitrineCtx.Provider value={{ vitrine, erro, carregando, recarregar }}>
      <NavCtx.Provider value={navegar}>
        <Intro />
        <AvisoTopo />
        <Nav />
        <main id="conteudo">{idProduto ? <PaginaProduto key={idProduto} id={idProduto} /> : <Inicio />}</main>
        <Rodape />
        <BotaoWhats />
        <BarraCarrinho />
        <CarrinhoGaveta />
      </NavCtx.Provider>
    </VitrineCtx.Provider>
  )
}
