import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Personalizados from './Personalizados'
import { chamar, chamarPerso, enviarFoto, gravarPasse, lerPasse, SessaoExpirada, type Dados, type PedidoAdmin, type Personalizado, type ProdutoAdmin, type SiteProduto } from './api'
import { abertoPeloIcone, ativar, desativar, ehIOS, situacao, temSuporte } from './push'
import { SLUG, brl, numeroWhats } from '../api'
import { LOGO_MARCA } from '../logos'
import { Icone } from '../componentes'
import './admin.css'

const STATUS: Record<string, string> = { orcamento: 'Novo / orçamento', producao: 'Em produção', pronto: 'Pronto', entregue: 'Entregue', cancelado: 'Cancelado' }
const SITE_VAZIO: SiteProduto = { publicado: true, fotos: [], descricao: '', precoPromo: 0, destaque: false, cores: '', prazo: '', ordem: 0 }
const Seta = { esq: Icone.voltar, dir: <svg viewBox="0 0 24 24" aria-hidden><path d="m10 6 6 6-6 6" /></svg> }
type Aba = 'pedidos' | 'personalizados' | 'catalogo' | 'site' | 'avisos'

/* deixa a página do admin como "app" próprio: manifesto, título e fora dos buscadores */
function prepararPagina() {
  document.title = 'Admin · Duex 3D'
  const meta = (nome: string, valor: string) => {
    let m = document.querySelector(`meta[name="${nome}"]`) as HTMLMetaElement | null
    if (!m) { m = document.createElement('meta'); m.name = nome; document.head.appendChild(m) }
    m.content = valor
  }
  meta('robots', 'noindex, nofollow')
  meta('apple-mobile-web-app-capable', 'yes')
  meta('apple-mobile-web-app-title', 'Duex Admin')
  meta('apple-mobile-web-app-status-bar-style', 'black-translucent')
  const man = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null
  if (man) man.href = '/manifest-admin.webmanifest'
}

export default function Admin() {
  const [logado, setLogado] = useState(() => !!lerPasse())
  useEffect(prepararPagina, [])
  if (!logado) return <Login onEntrar={() => setLogado(true)} />
  return <Painel onSair={() => { gravarPasse(''); setLogado(false) }} />
}

/* ---------------- login ---------------- */
function Login({ onEntrar }: { onEntrar: () => void }) {
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const entrar = async (e: FormEvent) => {
    e.preventDefault()
    if (!senha) return
    setOcupado(true)
    setErro('')
    try {
      const r = await chamar<{ passe: string }>('login', { slug: SLUG, senha })
      gravarPasse(r.passe)
      onEntrar()
    } catch (er) {
      setErro((er as Error).message)
      setOcupado(false)
    }
  }
  return (
    <div className="adm-login">
      <form onSubmit={entrar} className="adm-login-caixa">
        <img src={LOGO_MARCA} alt="Duex 3D Store" />
        <h1>Área da loja</h1>
        <p>Digite a senha para ver pedidos, catálogo e configurações.</p>
        <label className="adm-campo">
          <span>Senha</span>
          <div className="adm-senha">
            <input type={ver ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" autoFocus />
            <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder senha' : 'Mostrar senha'}>{ver ? 'Ocultar' : 'Mostrar'}</button>
          </div>
        </label>
        {erro && <p className="adm-erro" role="alert">{erro}</p>}
        <button className="adm-btn primario grande" disabled={ocupado || !senha}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
        <a href="/" className="adm-link">Voltar para a loja</a>
      </form>
    </div>
  )
}

/* ---------------- painel ---------------- */
function Painel({ onSair }: { onSair: () => void }) {
  const [aba, setAba] = useState<Aba>(() => (location.hash.slice(1) as Aba) || 'pedidos')
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [persos, setPersos] = useState<Personalizado[] | null>(null)
  const [erroPersos, setErroPersos] = useState('')
  const vistos = useRef<Set<string> | null>(null)
  const [novos, setNovos] = useState(0)

  const carregar = useCallback(async () => {
    try {
      const d = await chamar<Dados & { ok: true }>('dados')
      setDados(d)
      setErro('')
      // conta pedidos que chegaram desde que o painel foi aberto
      const ids = new Set(d.vendas.map((v) => v.id))
      if (vistos.current) {
        const chegou = [...ids].filter((id) => !vistos.current!.has(id)).length
        if (chegou) { setNovos((n) => n + chegou); setAviso(`${chegou === 1 ? 'Chegou 1 pedido novo' : `Chegaram ${chegou} pedidos novos`}!`) }
      }
      vistos.current = ids
    } catch (e) {
      if (e instanceof SessaoExpirada) return onSair()
      setErro((e as Error).message)
    }
  }, [onSair])

  const carregarPersos = useCallback(async () => {
    try {
      const { pedidos } = await chamarPerso<{ pedidos: Personalizado[] }>('listar')
      setPersos(pedidos)
      setErroPersos('')
    } catch (e) {
      if (e instanceof SessaoExpirada) return onSair()
      setErroPersos((e as Error).message)
    }
  }, [onSair])

  useEffect(() => {
    const atualizar = () => { carregar(); carregarPersos() }
    atualizar()
    const t = setInterval(() => document.visibilityState === 'visible' && atualizar(), 20000)
    const v = () => document.visibilityState === 'visible' && atualizar()
    document.addEventListener('visibilitychange', v)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v) }
  }, [carregar, carregarPersos])
  useEffect(() => { history.replaceState(null, '', '/admin#' + aba); if (aba === 'pedidos') setNovos(0) }, [aba])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 4000); return () => clearTimeout(t) }, [aviso])

  const qtdNovos = (persos ?? []).filter((p) => p.status === 'novo').length
  const abas: [Aba, string][] = [['pedidos', 'Pedidos'], ['personalizados', 'Personalizados'], ['catalogo', 'Catálogo'], ['site', 'Site'], ['avisos', 'Avisos']]
  return (
    <div className="adm">
      <header className="adm-topo">
        <a href="/" className="adm-marca" title="Ver a loja"><img src={LOGO_MARCA} alt="Duex 3D Store" /><span>Admin</span></a>
        <nav className="adm-abas" aria-label="Seções do admin">
          {abas.map(([id, nome]) => (
            <button key={id} className={aba === id ? 'ativa' : ''} onClick={() => setAba(id)}>
              {nome}{id === 'pedidos' && novos > 0 && <span className="adm-bolha">{novos}</span>}{id === 'personalizados' && qtdNovos > 0 && <span className="adm-bolha">{qtdNovos}</span>}
            </button>
          ))}
        </nav>
        <button className="adm-sair" onClick={onSair}>Sair</button>
      </header>
      <main className="adm-corpo">
        {erro && <p className="adm-erro">{erro} <button className="adm-link" onClick={carregar}>Tentar de novo</button></p>}
        {!dados ? <div className="adm-carregando"><span /></div> : (
          <>
            {aba === 'pedidos' && <Pedidos dados={dados} recarregar={carregar} />}
            {aba === 'personalizados' && <Personalizados pedidos={persos} erro={erroPersos} recarregar={carregarPersos} />}
            {aba === 'catalogo' && <Catalogo dados={dados} recarregar={carregar} />}
            {aba === 'site' && <Site dados={dados} recarregar={carregar} onSair={onSair} />}
            {aba === 'avisos' && <Avisos />}
          </>
        )}
      </main>
      {aviso && <div className="adm-toast" role="status">{aviso}</div>}
    </div>
  )
}

/* ---------------- pedidos ---------------- */
const totalPedido = (v: PedidoAdmin) => v.itens.reduce((s, i) => s + i.qtd * i.precoUnit, 0) + (v.freteCobrado || 0) - (v.desconto || 0)
const dataBR = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '')

function Pedidos({ dados, recarregar }: { dados: Dados; recarregar: () => Promise<void> }) {
  const [filtro, setFiltro] = useState<'abertos' | 'site' | 'todos' | string>('abertos')
  const [busca, setBusca] = useState('')
  const [salvando, setSalvando] = useState('')
  const lista = dados.vendas.filter((v) => {
    if (filtro === 'abertos' && !['orcamento', 'producao', 'pronto'].includes(v.status)) return false
    if (filtro === 'site' && v.origem !== 'site') return false
    if (!['abertos', 'site', 'todos'].includes(filtro) && v.status !== filtro) return false
    const b = busca.trim().toLowerCase()
    return !b || `${v.numero} ${v.cliente} ${v.contato}`.toLowerCase().includes(b)
  })
  const mudar = async (v: PedidoAdmin, c: { status?: string; pago?: boolean }) => {
    setSalvando(v.id)
    try { await chamar('atualizarPedido', { id: v.id, ...c }); await recarregar() } catch (e) { alert((e as Error).message) }
    setSalvando('')
  }
  const contar = (f: (v: PedidoAdmin) => boolean) => dados.vendas.filter(f).length
  return (
    <section>
      <div className="adm-cab"><h2>Pedidos</h2><p>Pedidos feitos no site. A lista se atualiza sozinha.</p></div>
      <div className="adm-filtros">
        {[
          ['abertos', `Em aberto (${contar((v) => ['orcamento', 'producao', 'pronto'].includes(v.status))})`],
          ['site', `Do site (${contar((v) => v.origem === 'site')})`],
          ['orcamento', 'Novos'], ['producao', 'Em produção'], ['pronto', 'Prontos'], ['entregue', 'Entregues'], ['cancelado', 'Cancelados'], ['todos', 'Todos'],
        ].map(([id, nome]) => <button key={id} className={filtro === id ? 'ativo' : ''} onClick={() => setFiltro(id)}>{nome}</button>)}
      </div>
      <input className="adm-busca" type="search" placeholder="Buscar por número, cliente ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {lista.length === 0 && <p className="adm-vazio">Nenhum pedido aqui.</p>}
      <div className="adm-pedidos">
        {lista.map((v) => {
          const tel = numeroWhats(v.contato)
          const msg = `Olá${v.cliente ? ', ' + v.cliente.split(' ')[0] : ''}! Aqui é da Duex 3D, sobre o seu pedido #${v.numero}.`
          return (
            <article key={v.id} className={'adm-pedido s-' + v.status}>
              <div className="adm-pedido-topo">
                <div><b>#{v.numero}</b> <span className="adm-mudo">{dataBR(v.data)}{v.criadoEm ? ' · ' + new Date(v.criadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''}</span></div>
                <div className="adm-selos">
                  {v.origem === 'site' && <span className="adm-selo rosa">Site</span>}
                  {v.canal && v.origem !== 'site' && <span className="adm-selo">{v.canal}</span>}
                </div>
              </div>
              <div className="adm-cliente">
                <strong>{v.cliente || 'Sem nome'}</strong>
                {v.contato && <span className="adm-mudo">{v.contato}</span>}
              </div>
              <ul className="adm-itens">{v.itens.map((i, k) => <li key={k}><span>{i.qtd}× {i.descricao}</span><b>{brl(i.qtd * i.precoUnit)}</b></li>)}</ul>
              <div className="adm-total"><span>Total</span><strong>{brl(totalPedido(v))}</strong></div>
              {v.obs && <p className="adm-obs">{v.obs}</p>}
              <div className="adm-pedido-acoes">
                <select value={v.status} disabled={salvando === v.id} onChange={(e) => mudar(v, { status: e.target.value })} aria-label="Status">
                  {Object.entries(STATUS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
                </select>
                <button className={'adm-pago' + (v.pago ? ' sim' : '')} disabled={salvando === v.id} onClick={() => mudar(v, { pago: !v.pago })}>{v.pago ? 'Pago' : 'Marcar pago'}</button>
                {tel && <a className="adm-btn whats" href={`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">WhatsApp</a>}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

/* ---------------- catálogo ---------------- */
function Catalogo({ dados, recarregar }: { dados: Dados; recarregar: () => Promise<void> }) {
  const [editando, setEditando] = useState<ProdutoAdmin | null>(null)
  const [busca, setBusca] = useState('')
  const grupos = useMemo(() => {
    const b = busca.trim().toLowerCase()
    const m = new Map<string, ProdutoAdmin[]>()
    for (const p of dados.produtos) {
      if (b && !`${p.nome} ${p.categoria}`.toLowerCase().includes(b)) continue
      const c = p.categoria.trim() || 'Sem categoria'
      m.set(c, [...(m.get(c) ?? []), p])
    }
    return [...m.entries()].sort((a, b2) => (a[0] === 'Sem categoria' ? 1 : b2[0] === 'Sem categoria' ? -1 : a[0].localeCompare(b2[0])))
      .map(([c, ps]) => [c, ps.sort((a, b2) => a.site.ordem - b2.site.ordem || a.nome.localeCompare(b2.nome))] as const)
  }, [dados.produtos, busca])
  const [ocupado, setOcupado] = useState('')
  const [lote, setLote] = useState(false)
  const [erro, setErro] = useState('')
  const rapido = async (p: ProdutoAdmin, c: Partial<SiteProduto>) => {
    setOcupado(p.id)
    setErro('')
    try { await chamar('salvarProduto', { produto: { ...p, site: { ...SITE_VAZIO, ...p.site, ...c } } }); await recarregar() } catch (e) { setErro((e as Error).message) }
    setOcupado('')
  }
  const categorias = [...new Set(dados.produtos.map((p) => p.categoria).filter(Boolean))].sort()
  const noTopo = dados.produtos.filter((p) => p.site.publicado && p.site.destaque ).length
  return (
    <section>
      <div className="adm-cab linha">
        <div><h2>Catálogo</h2><p>{dados.produtos.filter((p) => p.site.publicado).length} no site · {noTopo} em destaque</p></div>
        <div className="adm-selos"><button className="adm-btn" onClick={() => setLote(!lote)} aria-expanded={lote}>Desconto em vários</button>
        <button className="adm-btn primario" onClick={() => setEditando({ id: '', nome: '', categoria: '', preco: 0, site: { ...SITE_VAZIO } })}>+ Novo produto</button></div>
      </div>
      {lote && <DescontoEmLote produtos={dados.produtos} categorias={categorias} recarregar={recarregar} onFechar={() => setLote(false)} />}
      {erro && <p className="adm-erro" role="alert">{erro}</p>}
      <input className="adm-busca" type="search" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {dados.produtos.length === 0 && <p className="adm-vazio">Nenhum produto ainda. Toque em "+ Novo produto".</p>}
      {grupos.map(([cat, ps]) => (
        <div key={cat} className="adm-grupo">
          <h3>{cat} <span className="adm-mudo">{ps.length}</span></h3>
          <div className="adm-produtos">
            {ps.map((p) => {
              const promo = p.site.precoPromo > 0 && p.site.precoPromo < p.preco
              return (
                <div key={p.id} className={'adm-cartao-produto' + (p.site.publicado ? '' : ' oculto')}>
                <button className="adm-produto" onClick={() => setEditando(p)}>
                  <div className="adm-produto-foto">{p.site.fotos[0] ? <img src={p.site.fotos[0]} alt="" loading="lazy" /> : <span>sem foto</span>}</div>
                  <div className="adm-produto-info">
                    <strong>{p.nome}</strong>
                    <span>{promo ? <><s>{brl(p.preco)}</s> <b className="rosa">{brl(p.site.precoPromo)}</b></> : p.preco > 0 ? brl(p.preco) : 'Valor a combinar'}</span>
                    <div className="adm-selos">
                      <span className={'adm-selo' + (p.site.publicado ? ' verde' : '')}>{p.site.publicado ? 'No site' : 'Oculto'}</span>
                      {p.site.destaque && <span className="adm-selo rosa">Destaque</span>}
                      {promo && <span className="adm-selo rosa">-{Math.round((1 - p.site.precoPromo / p.preco) * 100)}%</span>}
                    </div>
                  </div>
                </button>
                <div className="adm-rapidas">
                  <button disabled={!!ocupado} onClick={() => rapido(p, { publicado: !p.site.publicado })}>{ocupado === p.id ? 'Salvando' : p.site.publicado ? 'Esconder' : 'Mostrar'}</button>
                  <button disabled={!!ocupado} onClick={() => rapido(p, { destaque: !p.site.destaque })}>{p.site.destaque ? 'Tirar destaque' : 'Destacar'}</button>
                  <button onClick={() => setEditando({ ...p, id: '', nome: `${p.nome} (cópia)`, site: { ...p.site, fotos: [], publicado: false } })}>Duplicar</button>
                </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
      {editando && <EditorProduto inicial={editando} categorias={categorias} onFechar={() => setEditando(null)} onSalvo={async () => { setEditando(null); await recarregar() }} />}
    </section>
  )
}

function DescontoEmLote({ produtos, categorias, recarregar, onFechar }: { produtos: ProdutoAdmin[]; categorias: string[]; recarregar: () => Promise<void>; onFechar: () => void }) {
  const [cat, setCat] = useState('')
  const [pct, setPct] = useState(10)
  const [feitos, setFeitos] = useState(-1)
  const [msg, setMsg] = useState('')
  const alvo = produtos.filter((p) => p.preco > 0 && (!cat || p.categoria === cat))
  const aplicar = async () => {
    if (!confirm(pct ? `Aplicar ${pct}% de desconto em ${alvo.length} produto(s)? Descontos que eles já têm serão trocados.` : `Tirar o desconto de ${alvo.length} produto(s)?`)) return
    setMsg('')
    let n = 0
    setFeitos(0)
    try {
      for (const p of alvo) {
        await chamar('salvarProduto', { produto: { ...p, site: { ...SITE_VAZIO, ...p.site, precoPromo: pct ? Math.round(p.preco * (100 - pct)) / 100 : 0 } } })
        setFeitos(++n)
      }
      setMsg(`Pronto: ${n} produto(s) atualizado(s).`)
    } catch (e) { setMsg(`Parou depois de ${n} de ${alvo.length}: ${(e as Error).message}`) }
    setFeitos(-1)
    await recarregar()
  }
  return (
    <div className="adm-cartao adm-lote">
      <h3>Desconto em vários produtos</h3>
      <label className="adm-campo"><span>Em quais</span><select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todos os produtos</option>{categorias.map((c) => <option key={c}>{c}</option>)}</select></label>
      <div className="adm-desconto">{[5, 10, 15, 20, 30, 0].map((d) => <button key={d} className={pct === d ? 'ativo' : ''} onClick={() => setPct(d)}>{d ? `${d}%` : 'Tirar desconto'}</button>)}</div>
      {msg && <p className={msg.startsWith('Pronto') ? 'adm-ok' : 'adm-erro'} role="status">{msg}</p>}
      <div className="adm-selos">
        <button className="adm-btn primario" disabled={feitos >= 0 || !alvo.length} onClick={aplicar}>{feitos >= 0 ? `Salvando ${feitos} de ${alvo.length}` : `Aplicar em ${alvo.length}`}</button>
        <button className="adm-btn" disabled={feitos >= 0} onClick={onFechar}>Fechar</button>
      </div>
    </div>
  )
}

function EditorProduto({ inicial, categorias, onFechar, onSalvo }: { inicial: ProdutoAdmin; categorias: string[]; onFechar: () => void; onSalvo: () => Promise<void> }) {
  const [p, setP] = useState<ProdutoAdmin>(() => ({ ...inicial, site: { ...SITE_VAZIO, ...inicial.site } }))
  const [idProvisorio] = useState(() => inicial.id || 'p' + Date.now().toString(36))
  const [enviando, setEnviando] = useState(0)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const arq = useRef<HTMLInputElement>(null)
  const novas = useRef<string[]>([])
  const set = (c: Partial<ProdutoAdmin>) => setP((x) => ({ ...x, ...c }))
  const setS = (c: Partial<SiteProduto>) => setP((x) => ({ ...x, site: { ...x.site, ...c } }))
  const pct = p.preco > 0 && p.site.precoPromo > 0 && p.site.precoPromo < p.preco ? Math.round((1 - p.site.precoPromo / p.preco) * 100) : 0

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const enviar = async (lista: FileList) => {
    setErro('')
    const fs = [...lista].slice(0, 10 - p.site.fotos.length)
    setEnviando(fs.length)
    for (const f of fs) {
      try {
        const u = await enviarFoto(inicial.id || idProvisorio, f)
        novas.current.push(u)
        setP((x) => ({ ...x, site: { ...x.site, fotos: [...x.site.fotos, u] } }))
      } catch (e) { setErro((e as Error).message) }
      setEnviando((n) => n - 1)
    }
    if (arq.current) arq.current.value = ''
  }
  const mover = (i: number, d: number) => setP((x) => {
    const f = [...x.site.fotos], j = i + d
    if (j < 0 || j >= f.length) return x
    ;[f[i], f[j]] = [f[j], f[i]]
    return { ...x, site: { ...x.site, fotos: f } }
  })
  const fechar = () => {
    for (const u of novas.current) if (!inicial.site.fotos.includes(u)) chamar('apagarFoto', { url: u }).catch(() => {})
    onFechar()
  }
  const salvar = async () => {
    if (!p.nome.trim()) return setErro('Dê um nome ao produto.')
    if (p.preco < 0) return setErro('Confira o preço.')
    if (p.site.precoPromo > 0 && p.site.precoPromo >= p.preco) return setErro('O preço com desconto precisa ser menor que o preço normal.')
    setSalvando(true)
    setErro('')
    try {
      await chamar('salvarProduto', { produto: { ...p, id: inicial.id || idProvisorio } })
      for (const u of inicial.site.fotos) if (!p.site.fotos.includes(u)) chamar('apagarFoto', { url: u }).catch(() => {})
      await onSalvo()
    } catch (e) { setErro((e as Error).message); setSalvando(false) }
  }
  const excluir = async () => {
    if (!confirm(`Excluir "${inicial.nome}" de vez? Os pedidos antigos continuam guardados.\n\nSe quiser só tirar do site, desmarque "Mostrar no site".`)) return
    setSalvando(true)
    try { await chamar('excluirProduto', { id: inicial.id }); await onSalvo() } catch (e) { setErro((e as Error).message); setSalvando(false) }
  }

  return (
    <div className="adm-folha-fundo" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <div className="adm-folha" role="dialog" aria-modal="true" aria-label={inicial.id ? 'Editar produto' : 'Novo produto'}>
        <header><h2>{inicial.id ? 'Editar produto' : 'Novo produto'}</h2><button className="adm-x" onClick={fechar} aria-label="Fechar">{Icone.fechar}</button></header>
        <div className="adm-folha-corpo">
          <div className="adm-fotos">
            {p.site.fotos.map((u, i) => (
              <div key={u} className="adm-foto">
                <img src={u} alt={`Foto ${i + 1}`} />
                {i === 0 && <span className="adm-capa">Capa</span>}
                <div className="adm-foto-acoes">
                  <button onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Mover para a esquerda">{Seta.esq}</button>
                  <button onClick={() => setS({ fotos: p.site.fotos.filter((x) => x !== u) })} aria-label="Remover foto">{Icone.fechar}</button>
                  <button onClick={() => mover(i, 1)} disabled={i === p.site.fotos.length - 1} aria-label="Mover para a direita">{Seta.dir}</button>
                </div>
              </div>
            ))}
            {Array.from({ length: enviando }).map((_, i) => <div key={'e' + i} className="adm-foto carregando"><span /></div>)}
            {p.site.fotos.length + enviando < 10 && <button className="adm-foto nova" onClick={() => arq.current?.click()}>+ Fotos</button>}
          </div>
          <input ref={arq} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files?.length && enviar(e.target.files)} />
          <p className="adm-dica">A primeira foto é a capa. Fotos quadradas, com fundo limpo, ficam melhores.</p>

          <label className="adm-campo"><span>Nome</span><input value={p.nome} onChange={(e) => set({ nome: e.target.value })} placeholder="Ex.: Vaso Geométrico Espiral" maxLength={120} /></label>
          <label className="adm-campo"><span>Categoria</span>
            <input value={p.categoria} onChange={(e) => set({ categoria: e.target.value })} list="adm-cats" placeholder="Ex.: Decoração" maxLength={60} />
            <datalist id="adm-cats">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <div className="adm-duas">
            <label className="adm-campo"><span>Preço (R$) <small>(vazio = valor a combinar)</small></span><input type="number" inputMode="decimal" min="0" step="0.01" value={p.preco || ''} onChange={(e) => set({ preco: Number(e.target.value) })} /></label>
            <label className="adm-campo"><span>Preço com desconto (R$)</span><input type="number" inputMode="decimal" min="0" step="0.01" value={p.site.precoPromo || ''} placeholder="sem desconto" onChange={(e) => setS({ precoPromo: Number(e.target.value) })} /></label>
          </div>
          <div className="adm-desconto">
            <span>Ou escolha o desconto:</span>
            {[0, 5, 10, 15, 20, 30].map((d) => (
              <button key={d} className={(d === 0 ? !p.site.precoPromo : pct === d) ? 'ativo' : ''} disabled={!p.preco} onClick={() => setS({ precoPromo: d === 0 ? 0 : Math.round(p.preco * (1 - d / 100) * 100) / 100 })}>{d === 0 ? 'Nenhum' : `${d}%`}</button>
            ))}
          </div>
          {pct > 0 && <p className="adm-dica rosa">No site: de <s>{brl(p.preco)}</s> por <b>{brl(p.site.precoPromo)}</b> ({pct}% off)</p>}
          <label className="adm-campo"><span>Descrição</span><textarea rows={5} value={p.site.descricao} onChange={(e) => setS({ descricao: e.target.value })} placeholder="Tamanho, material, para que serve" maxLength={3000} /></label>
          <p className="adm-dica">Dica: se a palavra “personalizado” aparecer no nome, na categoria ou na descrição, o cliente ganha um campo para escrever o nome que quer na peça.</p>
          <label className="adm-campo"><span>Cores que o cliente pode escolher <small>(separe por vírgula, deixe vazio se não tiver)</small></span><input value={p.site.cores} onChange={(e) => setS({ cores: e.target.value })} placeholder="Preto, Branco, Rosa" /></label>
          <div className="adm-duas">
            <label className="adm-campo"><span>Prazo de produção</span><input value={p.site.prazo} onChange={(e) => setS({ prazo: e.target.value })} placeholder="Ex.: 3 dias úteis" /></label>
            <label className="adm-campo"><span>Ordem <small>(menor aparece antes)</small></span><input type="number" step="1" value={p.site.ordem} onChange={(e) => setS({ ordem: Number(e.target.value) || 0 })} /></label>
          </div>
          <label className="adm-chave"><input type="checkbox" checked={p.site.publicado} onChange={(e) => setS({ publicado: e.target.checked })} /><span><b>Mostrar no site</b><small>Desmarque para esconder sem apagar</small></span></label>
          <label className="adm-chave"><input type="checkbox" checked={p.site.destaque} onChange={(e) => setS({ destaque: e.target.checked })} /><span><b>Destaque</b><small>Aparece primeiro na página inicial e no catálogo</small></span></label>
          {erro && <p className="adm-erro">{erro}</p>}
        </div>
        <footer>
          {inicial.id && <button className="adm-btn perigo" onClick={excluir} disabled={salvando}>Excluir</button>}
          <span style={{ flex: 1 }} />
          <button className="adm-btn" onClick={fechar} disabled={salvando}>Cancelar</button>
          <button className="adm-btn primario" onClick={salvar} disabled={salvando || enviando > 0}>{salvando ? 'Salvando…' : enviando ? 'Enviando fotos…' : 'Salvar'}</button>
        </footer>
      </div>
    </div>
  )
}

/* ---------------- configurações do site ---------------- */
function Site({ dados, recarregar, onSair }: { dados: Dados; recarregar: () => Promise<void>; onSair: () => void }) {
  const [s, setS] = useState<Record<string, string>>({ ...dados.site })
  const [msg, setMsg] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [senhas, setSenhas] = useState({ atual: '', nova: '', repete: '' })
  const [msgSenha, setMsgSenha] = useState('')
  const campo = (k: string, rotulo: string, ph = '', dica = '', area = false) => (
    <label className="adm-campo" key={k}>
      <span>{rotulo}{dica && <small> {dica}</small>}</span>
      {area ? <textarea rows={4} value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} placeholder={ph} /> : <input value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} placeholder={ph} />}
    </label>
  )
  const salvar = async () => {
    setSalvando(true)
    setMsg('')
    try { await chamar('salvarSite', { site: s }); await recarregar(); setMsg('Salvo! O site já mostra as mudanças.') } catch (e) { setMsg((e as Error).message) }
    setSalvando(false)
  }
  const trocar = async (e: FormEvent) => {
    e.preventDefault()
    setMsgSenha('')
    if (senhas.nova !== senhas.repete) return setMsgSenha('As senhas novas não são iguais.')
    try {
      const r = await chamar<{ passe: string }>('trocarSenha', { atual: senhas.atual, nova: senhas.nova })
      gravarPasse(r.passe)
      setSenhas({ atual: '', nova: '', repete: '' })
      setMsgSenha('Senha trocada. Os outros aparelhos vão precisar entrar de novo.')
    } catch (er) {
      if (er instanceof SessaoExpirada) return onSair()
      setMsgSenha((er as Error).message)
    }
  }
  return (
    <section>
      <div className="adm-cab"><h2>Configurações do site</h2><p>O que aparece para os clientes.</p></div>
      <div className="adm-cartao">
        <h3>Contato</h3>
        {campo('whatsapp', 'WhatsApp que recebe os pedidos', '(88) 99999-1234', '— obrigatório para os botões de WhatsApp aparecerem')}
        {campo('instagram', 'Instagram', '@duex3d')}
        {campo('cidade', 'Cidade', 'Sobral - CE')}
      </div>
      <div className="adm-cartao">
        <h3>Textos</h3>
        {campo('aviso', 'Faixa dourada no topo', 'Encomendas de Natal até 15/12', '(vazio = sem faixa)')}
        {campo('titulo', 'Título principal', 'Sua ideia, impressa em 3D')}
        {campo('subtitulo', 'Frase abaixo do título', 'Miniaturas, presentes e peças com o seu nome')}
        {campo('sobre', 'Sobre a loja', 'Quem vocês são e como trabalham', '', true)}
      </div>
      <div className="adm-cartao">
        <h3>Venda e entrega</h3>
        {campo('prazoPadrao', 'Prazo de produção padrão', '3 a 5 dias úteis')}
        {campo('entrega', 'Entrega', 'Retirada no centro ou envio para todo o Brasil')}
        {campo('pagamento', 'Formas de pagamento', 'Pix, cartão de crédito e débito')}
      </div>
      <div className="adm-salvar">
        {msg && <span className={msg.startsWith('Salvo') ? 'ok' : 'erro'}>{msg}</span>}
        <button className="adm-btn primario grande" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar configurações'}</button>
      </div>
      <form className="adm-cartao" onSubmit={trocar}>
        <h3>Trocar a senha do admin</h3>
        <label className="adm-campo"><span>Senha atual</span><input type="password" autoComplete="current-password" value={senhas.atual} onChange={(e) => setSenhas({ ...senhas, atual: e.target.value })} /></label>
        <label className="adm-campo"><span>Nova senha <small>(mínimo 8 caracteres; misture letras, números e símbolos)</small></span><input type="password" autoComplete="new-password" value={senhas.nova} onChange={(e) => setSenhas({ ...senhas, nova: e.target.value })} /></label>
        <label className="adm-campo"><span>Repita a nova senha</span><input type="password" autoComplete="new-password" value={senhas.repete} onChange={(e) => setSenhas({ ...senhas, repete: e.target.value })} /></label>
        {msgSenha && <p className={msgSenha.startsWith('Senha trocada') ? 'adm-ok' : 'adm-erro'}>{msgSenha}</p>}
        <button className="adm-btn" disabled={!senhas.atual || !senhas.nova}>Trocar senha</button>
      </form>
    </section>
  )
}

/* ---------------- notificações ---------------- */
function Avisos() {
  const [st, setSt] = useState<'carregando' | 'ativo' | 'inativo' | 'bloqueado' | 'sem-suporte'>('carregando')
  const [msg, setMsg] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const ios = ehIOS()
  const icone = abertoPeloIcone()
  useEffect(() => { situacao().then(setSt).catch(() => setSt(temSuporte() ? 'inativo' : 'sem-suporte')) }, [])
  const ligar = async () => {
    setOcupado(true)
    setMsg('')
    try { await ativar(); setSt('ativo'); setMsg('Pronto! Este aparelho vai receber uma notificação a cada pedido novo.') } catch (e) { setMsg((e as Error).message); situacao().then(setSt).catch(() => {}) }
    setOcupado(false)
  }
  return (
    <section>
      <div className="adm-cab"><h2>Avisos de pedido</h2><p>Receba uma notificação no celular cada vez que alguém fizer um pedido no site.</p></div>
      <div className="adm-cartao">
        <h3>Este aparelho {st === 'ativo' ? <span className="adm-selo verde">Ativado</span> : <span className="adm-selo">Desligado</span>}</h3>
        {ios && !icone ? (
          <div className="adm-passos">
            <p><b>No iPhone, as notificações só funcionam com o admin instalado na Tela de Início.</b> Faça assim (uma vez só):</p>
            <ol>
              <li>Abra <b>duex3d.vercel.app/admin</b> no <b>Safari</b>.</li>
              <li>Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima, embaixo da tela).</li>
              <li>Role e toque em <b>Adicionar à Tela de Início</b> → <b>Adicionar</b>.</li>
              <li>Feche o Safari e abra o <b>ícone "Duex Admin"</b> que apareceu na tela do iPhone.</li>
              <li>Entre com a senha, venha em <b>Avisos</b> e toque em <b>Ativar notificações</b> → <b>Permitir</b>.</li>
            </ol>
            <p className="adm-dica">Precisa do iOS 16.4 ou mais novo (Ajustes → Geral → Sobre → Versão do iOS).</p>
          </div>
        ) : st === 'sem-suporte' ? (
          <p>Este navegador não aceita notificações. No Android, use o Chrome; no computador, Chrome, Edge ou Safari.</p>
        ) : st === 'bloqueado' ? (
          <p className="adm-erro">As notificações estão bloqueadas para este site. {ios ? 'No iPhone: Ajustes → Notificações → Duex Admin → Permitir Notificações.' : 'Libere nas configurações do navegador (cadeado ao lado do endereço → Notificações → Permitir) e recarregue.'}</p>
        ) : st === 'ativo' ? (
          <>
            <p>Tudo certo: quando chegar um pedido, aparece uma notificação aqui, mesmo com o app fechado. {ios && 'Se não aparecer, confira em Ajustes → Notificações → Duex Admin.'}</p>
            <button className="adm-btn" onClick={async () => { await desativar(); setSt('inativo') }}>Desligar neste aparelho</button>
          </>
        ) : (
          <button className="adm-btn primario grande" onClick={ligar} disabled={ocupado || st === 'carregando'}>{ocupado ? 'Ativando…' : 'Ativar notificações'}</button>
        )}
        {msg && <p className={msg.startsWith('Pronto') ? 'adm-ok' : 'adm-erro'}>{msg}</p>}
        <p className="adm-dica">Ative em cada celular ou computador que deve tocar quando chegar pedido.</p>
      </div>
      <div className="adm-cartao">
        <h3>Outros avisos (sempre ligados)</h3>
        <ul className="adm-lista">
          <li>O pedido aparece aqui em <b>Pedidos</b>.</li>
          <li>O cliente é levado ao <b>WhatsApp da loja</b> com o pedido escrito.</li>
        </ul>
      </div>
    </section>
  )
}
