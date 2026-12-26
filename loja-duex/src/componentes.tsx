import { useEffect, useState } from 'react'
import { useVitrine } from './App'
import { useCarrinho } from './carrinho'
import { aceitaTexto, brl, descontoPct, linkInstagram, linkProduto, linkWhats, listaCores, numeroWhats, linkOrcamento, precoFinal, semValor, temPromo, type Produto } from './api'
import { LOGO, LOGO_MARCA } from './logos'

/* ---------- ícones ---------- */
export const Icone = {
  carrinho: <svg viewBox="0 0 24 24" aria-hidden><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" /><circle cx="10" cy="20.5" r="1.3" /><circle cx="17" cy="20.5" r="1.3" /></svg>,
  whats: <svg viewBox="0 0 24 24" aria-hidden className="preenchido"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.6 1.1 2.8.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.3z" /></svg>,
  insta: <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" className="preenchido" /></svg>,
  foto: <svg viewBox="0 0 24 24" aria-hidden><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" /><circle cx="12" cy="13" r="3.6" /></svg>,
  voltar: <svg viewBox="0 0 24 24" aria-hidden><path d="m14 6-6 6 6 6" /></svg>,
  fechar: <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>,
  busca: <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  menu: <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  mais: <svg viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" /></svg>,
  menos: <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12h14" /></svg>,
  lixo: <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>,
  check: <svg viewBox="0 0 24 24" aria-hidden><path d="m5 12 5 5 9-10" /></svg>,
  compartilhar: <svg viewBox="0 0 24 24" aria-hidden><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></svg>,
}

/* ---------- topo ---------- */
export function AvisoTopo() {
  const { vitrine } = useVitrine()
  const aviso = vitrine?.loja.site.aviso?.trim()
  return aviso ? <div className="aviso-topo">{aviso}</div> : null
}

const LINKS: [string, string][] = [['/catalogo', 'Catálogo'], ['/personalizar', 'Personalizar'], ['/pedidos-personalizados', 'Pedidos personalizados'], ['/pedido', 'Fazer pedido']]

export function Nav({ rota }: { rota: string }) {
  const { itens, ultimoAdd } = useCarrinho()
  const { vitrine } = useVitrine()
  const qtd = itens.reduce((s, i) => s + i.qtd, 0)
  const [menu, setMenu] = useState(false)
  const [pulo, setPulo] = useState(false)
  useEffect(() => setMenu(false), [rota])
  useEffect(() => {
    if (!menu) return
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    addEventListener('keydown', esc)
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', esc) }
  }, [menu])
  useEffect(() => {
    if (!ultimoAdd) return
    setPulo(true)
    const t = setTimeout(() => setPulo(false), 500)
    return () => clearTimeout(t)
  }, [ultimoAdd])
  const whats = vitrine?.loja.site.whatsapp
  return (
    <header className={'nav' + (menu ? ' menu-aberto' : '')}>
      <div className="nav-linha">
        <a href="/" className="nav-logo" aria-label="Duex 3D Store, página inicial" onClick={() => setMenu(false)}><img src={LOGO_MARCA} alt="" width="480" height="145" /></a>
        <nav className="nav-links" id="menu" aria-label="Principal">
          {LINKS.map(([h, t]) => <a key={h} href={h} aria-current={rota === h ? 'page' : undefined} onClick={() => setMenu(false)}>{t}</a>)}
          {numeroWhats(whats) && <a className="so-menu" href={linkWhats(whats, 'Olá! Vim pelo site da Duex 3D.')} target="_blank" rel="noreferrer">WhatsApp</a>}
        </nav>
        <a href="/pedido" className={'nav-pedido' + (pulo ? ' pulo' : '')} aria-label={`Seu pedido, ${qtd} ${qtd === 1 ? 'item' : 'itens'}`}>
          {Icone.carrinho}{qtd > 0 && <span className="bolha">{qtd}</span>}
        </a>
        <button className="btn-menu" onClick={() => setMenu(!menu)} aria-label={menu ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menu} aria-controls="menu">{menu ? Icone.fechar : Icone.menu}</button>
      </div>
    </header>
  )
}

/* ---------- produto ---------- */
export function Foto({ src, alt, prioridade }: { src?: string; alt: string; prioridade?: boolean }) {
  const [erro, setErro] = useState(false)
  if (!src || erro) return <div className="foto-vazia" role="img" aria-label={alt || 'Sem foto'}><img src={LOGO_MARCA} alt="" /></div>
  return <img src={src} alt={alt} loading={prioridade ? 'eager' : 'lazy'} decoding="async" onError={() => setErro(true)} />
}

export function Preco({ p }: { p: Produto }) {
  if (semValor(p)) return <div className="preco"><strong>Valor a combinar</strong></div>
  return (
    <div className="preco">
      <strong>{brl(precoFinal(p))}</strong>
      {temPromo(p) && <><s>{brl(p.preco)}</s><span className="desconto">{descontoPct(p)}% off</span></>}
    </div>
  )
}

export function CardProduto({ p, prioridade }: { p: Produto; prioridade?: boolean }) {
  const { adicionar } = useCarrinho()
  const { vitrine } = useVitrine()
  const [ok, setOk] = useState(false)
  const escolher = listaCores(p).length > 0 || aceitaTexto(p)
  return (
    <article className="card">
      <a href={linkProduto(p)} className="card-foto" tabIndex={-1} aria-hidden><Foto src={p.fotos[0]} alt="" prioridade={prioridade} /></a>
      <div className="card-info">
        <a href={linkProduto(p)} className="card-nome">{p.nome}</a>
        <Preco p={p} />
      </div>
      {semValor(p) ? (
        <a href={linkOrcamento(vitrine?.loja.site.whatsapp, p)} target="_blank" rel="noreferrer" className="btn linha pequeno" aria-label={`Pedir o valor de ${p.nome}`}>Pedir valor</a>
      ) : escolher ? (
        <a href={linkProduto(p)} className="btn linha pequeno" aria-label={`Escolher opções de ${p.nome}`}>Escolher</a>
      ) : (
        <button className="btn linha pequeno" aria-label={`Adicionar ${p.nome} ao pedido`} onClick={() => { adicionar(p.id, 1, ''); setOk(true); setTimeout(() => setOk(false), 1400) }}>
          {ok ? <>{Icone.check} Adicionado</> : 'Adicionar'}
        </button>
      )}
    </article>
  )
}

export function Quantidade({ valor, mudar, min = 1 }: { valor: number; mudar: (n: number) => void; min?: number }) {
  return (
    <div className="qtd" role="group" aria-label="Quantidade">
      <button type="button" onClick={() => mudar(valor - 1)} disabled={valor <= min} aria-label="Diminuir">{Icone.menos}</button>
      <span aria-live="polite">{valor}</span>
      <button type="button" onClick={() => mudar(valor + 1)} disabled={valor >= 200} aria-label="Aumentar">{Icone.mais}</button>
    </div>
  )
}

/* ---------- barra fixa quando há itens ---------- */
export function BarraPedido() {
  const { vitrine } = useVitrine()
  const { linhas } = useCarrinho()
  const ls = linhas(vitrine?.produtos ?? [])
  if (!ls.length) return null
  const total = ls.reduce((s, l) => s + l.total, 0)
  const qtd = ls.reduce((s, l) => s + l.item.qtd, 0)
  return <a className="barra-pedido" href="/pedido"><span>{qtd} {qtd === 1 ? 'item' : 'itens'}, {brl(total)}</span><strong>Ver pedido</strong></a>
}

/* ---------- rodapé ---------- */
export function Rodape() {
  const { vitrine } = useVitrine()
  const s = vitrine?.loja.site ?? {}
  const insta = linkInstagram(s.instagram)
  return (
    <footer className="rodape">
      <div className="rodape-grade">
        <img src={LOGO} alt="Duex 3D Store" loading="lazy" width="1200" height="660" />
        <nav aria-label="Rodapé">
          {LINKS.map(([h, t]) => <a key={h} href={h}>{t}</a>)}
        </nav>
        <div>
          {numeroWhats(s.whatsapp) && <a href={linkWhats(s.whatsapp, 'Olá! Vim pelo site da Duex 3D.')} target="_blank" rel="noreferrer">{Icone.whats} WhatsApp</a>}
          {insta && <a href={insta} target="_blank" rel="noreferrer">{Icone.insta} Instagram</a>}
          {s.cidade && <span>{s.cidade}</span>}
        </div>
      </div>
      <div className="rodape-base"><span>© {new Date().getFullYear()} Duex 3D Store</span><a href="/admin">Área da loja</a></div>
    </footer>
  )
}
