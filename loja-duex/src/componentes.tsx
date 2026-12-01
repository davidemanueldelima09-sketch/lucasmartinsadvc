import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useVitrine } from './App'
import { useCarrinho } from './carrinho'
import { brl, descontoPct, linkInstagram, linkProduto, linkWhats, listaCores, numeroWhats, precoFinal, temPromo, SISTEMA_URL, type Produto } from './api'

/* ---------- ícones ---------- */
export const Icone = {
  carrinho: <svg viewBox="0 0 24 24" aria-hidden><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" /><circle cx="10" cy="20.5" r="1.3" /><circle cx="17" cy="20.5" r="1.3" /></svg>,
  whats: <svg viewBox="0 0 24 24" aria-hidden className="preenchido"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.6 1.1 2.8.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.3z" /></svg>,
  insta: <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" className="preenchido" /></svg>,
  seta: <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  fechar: <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>,
  busca: <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  menu: <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  mais: <svg viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" /></svg>,
  menos: <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12h14" /></svg>,
  lixo: <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>,
  check: <svg viewBox="0 0 24 24" aria-hidden><path d="m5 12 5 5 9-10" /></svg>,
  compartilhar: <svg viewBox="0 0 24 24" aria-hidden><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></svg>,
}

/* ---------- animação ao rolar ---------- */
export function useRevelar<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { el.classList.add('visivel'); return }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target) } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    el.querySelectorAll('.revelar').forEach((x) => io.observe(x))
    if (el.classList.contains('revelar')) io.observe(el)
    return () => io.disconnect()
  })
  return ref
}

/* ---------- abertura com a logo (uma vez por visita) ---------- */
export function Intro() {
  const [fase, setFase] = useState<'on' | 'saindo' | 'off'>(() => {
    try {
      if (sessionStorage.getItem('duex:intro') || matchMedia('(prefers-reduced-motion: reduce)').matches || location.pathname !== '/') return 'off'
    } catch { return 'off' }
    return 'on'
  })
  useEffect(() => {
    if (fase !== 'on') return
    try { sessionStorage.setItem('duex:intro', '1') } catch { /* ignora */ }
    document.body.style.overflow = 'hidden'
    const t1 = setTimeout(() => setFase('saindo'), 1900)
    const t2 = setTimeout(() => { setFase('off'); document.body.style.overflow = '' }, 2600)
    return () => { clearTimeout(t1); clearTimeout(t2); document.body.style.overflow = '' }
  }, [fase])
  if (fase === 'off') return null
  return (
    <div className={'intro ' + fase} aria-hidden onClick={() => setFase('saindo')}>
      <div className="intro-palco">
        <img src="/img/logo-duex-marca-480.webp" alt="" className="intro-logo" />
        <svg className="intro-fio" viewBox="0 0 400 20" preserveAspectRatio="none">
          <defs>
            <linearGradient id="arcoiris" x1="0" x2="1">
              <stop offset="0" stopColor="#ff2d87" /><stop offset=".2" stopColor="#ff6a2b" /><stop offset=".4" stopColor="#ffc21a" />
              <stop offset=".6" stopColor="#2bd96b" /><stop offset=".8" stopColor="#1ec8ff" /><stop offset="1" stopColor="#a43bff" />
            </linearGradient>
          </defs>
          <path d="M2 10 H398" stroke="url(#arcoiris)" strokeWidth="6" strokeLinecap="round" fill="none" />
        </svg>
      </div>
    </div>
  )
}

/* ---------- topo ---------- */
export function AvisoTopo() {
  const { vitrine } = useVitrine()
  const aviso = vitrine?.loja.site.aviso?.trim()
  if (!aviso) return null
  return <div className="aviso-topo">{aviso}</div>
}

export function Nav() {
  const { itens, abrir, ultimoAdd } = useCarrinho()
  const { vitrine } = useVitrine()
  const qtd = itens.reduce((s, i) => s + i.qtd, 0)
  const [rolou, setRolou] = useState(false)
  const [menu, setMenu] = useState(false)
  const [pulo, setPulo] = useState(false)
  useEffect(() => {
    const f = () => setRolou(scrollY > 20)
    f()
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    if (!ultimoAdd) return
    setPulo(true)
    const t = setTimeout(() => setPulo(false), 600)
    return () => clearTimeout(t)
  }, [ultimoAdd])
  const whats = vitrine?.loja.site.whatsapp
  const links: [string, string][] = [['/#catalogo', 'Catálogo'], ['/#como-funciona', 'Como funciona'], ['/#personalizado', 'Personalizado'], ['/#duvidas', 'Dúvidas']]
  return (
    <header className={'nav' + (rolou ? ' rolou' : '')}>
      <div className="nav-pilula">
        <a href="/" className="nav-logo" aria-label="Duex 3D Store, página inicial"><img src="/img/logo-duex-marca-480.webp" alt="Duex 3D Store" width="120" height="50" /></a>
        <nav className={'nav-links' + (menu ? ' aberto' : '')} aria-label="Seções">
          {links.map(([h, t]) => <a key={h} href={h} onClick={() => setMenu(false)}>{t}</a>)}
          {numeroWhats(whats) && <a className="so-menu" href={linkWhats(whats, 'Olá! Vim pelo site da Duex 3D.')} target="_blank" rel="noreferrer">Falar no WhatsApp</a>}
        </nav>
        <div className="nav-acoes">
          <button className={'btn-carrinho' + (pulo ? ' pulo' : '')} onClick={() => abrir()} aria-label={`Abrir carrinho, ${qtd} ${qtd === 1 ? 'item' : 'itens'}`}>
            {Icone.carrinho}
            {qtd > 0 && <span className="bolha">{qtd}</span>}
          </button>
          <button className="btn-menu" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>{menu ? Icone.fechar : Icone.menu}</button>
        </div>
      </div>
    </header>
  )
}

/* ---------- produto ---------- */
export function Foto({ src, alt, className, prioridade }: { src?: string; alt: string; className?: string; prioridade?: boolean }) {
  const [erro, setErro] = useState(false)
  if (!src || erro)
    return (
      <div className={'foto-vazia ' + (className || '')} role="img" aria-label={alt}>
        <img src="/img/logo-duex-marca-480.webp" alt="" />
      </div>
    )
  return <img src={src} alt={alt} className={className} loading={prioridade ? 'eager' : 'lazy'} decoding="async" onError={() => setErro(true)} />
}

export function Preco({ p, grande }: { p: Produto; grande?: boolean }) {
  return (
    <div className={'preco' + (grande ? ' grande' : '')}>
      {temPromo(p) && <s>{brl(p.preco)}</s>}
      <strong>{brl(precoFinal(p))}</strong>
      {temPromo(p) && <span className="desconto">-{descontoPct(p)}%</span>}
    </div>
  )
}

export function CardProduto({ p, prioridade }: { p: Produto; prioridade?: boolean }) {
  const { adicionar } = useCarrinho()
  const [ok, setOk] = useState(false)
  const temCores = listaCores(p).length > 0
  return (
    <article className="card-produto revelar">
      <a href={linkProduto(p)} className="card-foto" aria-label={p.nome}>
        <Foto src={p.fotos[0]} alt={p.nome} prioridade={prioridade} />
        {p.fotos[1] && <Foto src={p.fotos[1]} alt="" className="foto-2" />}
        {temPromo(p) && <span className="selo-promo">-{descontoPct(p)}%</span>}
        {p.destaque && !temPromo(p) && <span className="selo-destaque">Destaque</span>}
      </a>
      <div className="card-info">
        {p.categoria && <span className="card-cat">{p.categoria}</span>}
        <a href={linkProduto(p)} className="card-nome">{p.nome}</a>
        <div className="card-rodape">
          <Preco p={p} />
          {temCores ? (
            <a href={linkProduto(p)} className="btn-add" aria-label={`Escolher cor de ${p.nome}`}>{Icone.mais}</a>
          ) : (
            <button className={'btn-add' + (ok ? ' ok' : '')} aria-label={`Adicionar ${p.nome} ao carrinho`} onClick={() => { adicionar(p.id, 1, ''); setOk(true); setTimeout(() => setOk(false), 1200) }}>
              {ok ? Icone.check : Icone.mais}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

/* ---------- botões flutuantes ---------- */
export function BotaoWhats() {
  const { vitrine } = useVitrine()
  const { itens } = useCarrinho()
  const n = vitrine?.loja.site.whatsapp
  if (!numeroWhats(n)) return null
  return (
    <a className={'whats-flutuante' + (itens.length ? ' sobe' : '')} href={linkWhats(n, 'Olá! Vim pelo site da Duex 3D e queria tirar uma dúvida.')} target="_blank" rel="noreferrer" aria-label="Falar no WhatsApp">
      {Icone.whats}
    </a>
  )
}

export function BarraCarrinho() {
  const { vitrine } = useVitrine()
  const { linhas, abrir, aberto } = useCarrinho()
  const ls = linhas(vitrine?.produtos ?? [])
  if (!ls.length || aberto) return null
  const total = ls.reduce((s, l) => s + l.total, 0)
  const qtd = ls.reduce((s, l) => s + l.item.qtd, 0)
  return (
    <button className="barra-carrinho" onClick={() => abrir()}>
      <span className="barra-qtd">{qtd}</span>
      <span>Ver carrinho</span>
      <strong>{brl(total)}</strong>
    </button>
  )
}

/* ---------- rodapé ---------- */
export function Rodape() {
  const { vitrine } = useVitrine()
  const s = vitrine?.loja.site ?? {}
  const insta = linkInstagram(s.instagram)
  return (
    <footer className="rodape">
      <div className="rodape-grade">
        <div>
          <img src="/img/logo-duex-1100.webp" alt="Duex 3D Store" className="rodape-logo" loading="lazy" />
          <p className="mudo">Peças em impressão 3D feitas sob encomenda{s.cidade ? `, em ${s.cidade}` : ''}.</p>
        </div>
        <div>
          <h4>Loja</h4>
          <a href="/#catalogo">Catálogo</a>
          <a href="/#como-funciona">Como funciona</a>
          <a href="/#personalizado">Peça personalizada</a>
          <a href="/#duvidas">Dúvidas</a>
        </div>
        <div>
          <h4>Contato</h4>
          {numeroWhats(s.whatsapp) && <a href={linkWhats(s.whatsapp, 'Olá! Vim pelo site da Duex 3D.')} target="_blank" rel="noreferrer">{Icone.whats} WhatsApp</a>}
          {insta && <a href={insta} target="_blank" rel="noreferrer">{Icone.insta} {s.instagram?.startsWith('@') ? s.instagram : 'Instagram'}</a>}
          {s.cidade && <span className="mudo">{s.cidade}</span>}
        </div>
      </div>
      <div className="rodape-base">
        <span>© {new Date().getFullYear()} Duex 3D Store</span>
        <a href={SISTEMA_URL + '/#loja'} className="mudo">Área do lojista</a>
      </div>
    </footer>
  )
}

export function Secao({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  const ref = useRevelar<HTMLElement>()
  return <section id={id} ref={ref} className={'secao ' + (className || '')}>{children}</section>
}
