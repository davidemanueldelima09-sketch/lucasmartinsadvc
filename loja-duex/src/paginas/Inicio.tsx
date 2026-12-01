import { useEffect, useMemo, useRef, useState } from 'react'
import { useVitrine } from '../App'
import { CardProduto, Icone, Secao } from '../componentes'
import HeroProdutos from '../HeroProdutos'
import { linkWhats, numeroWhats, precoFinal, temPromo, type Produto } from '../api'
import { LOGO, LOGO_MARCA } from '../logos'

const ORDENS = { destaques: 'Destaques', menor: 'Menor preço', maior: 'Maior preço', az: 'Nome (A–Z)', promo: 'Promoções' } as const
type Ordem = keyof typeof ORDENS

/** coloca o arco-íris na última palavra do título */
function TituloArco({ texto }: { texto: string }) {
  const t = texto.trim()
  const i = t.lastIndexOf(' ')
  if (i < 0) return <span className="texto-arco">{t}</span>
  return <>{t.slice(0, i)} <span className="texto-arco">{t.slice(i + 1)}</span></>
}

export default function Inicio() {
  const { vitrine, carregando, erro, recarregar } = useVitrine()
  const produtos = useMemo(() => vitrine?.produtos ?? [], [vitrine])
  const s = vitrine?.loja.site ?? {}
  const whats = s.whatsapp
  const temWhats = !!numeroWhats(whats)
  const destaques = produtos.filter((p) => p.destaque)
  // hero: os produtos marcados como destaque no sistema (com foto); se nenhum, os primeiros com foto
  const comFoto = (l: Produto[]) => l.filter((p) => p.fotos[0])
  // ordem de preferência: destaques com foto → qualquer produto com foto → destaques → qualquer produto publicado
  const heroItens = [comFoto(destaques), comFoto(produtos), destaques, produtos].find((l) => l.length)?.slice(0, 6) ?? []
  const textoHero = (
    <>
      <span className="etiqueta-hero"><i aria-hidden /> Impressão 3D sob encomenda</span>
      <h1><TituloArco texto={s.titulo?.trim() || 'Ideias que saem da impressora.'} /></h1>
      <p className="hero-sub">{s.subtitulo?.trim() || 'Peças em 3D feitas camada por camada, nas cores que você escolher. Decoração, presentes, utilidades e projetos sob medida.'}</p>
      <div className="hero-ctas">
        <a href="/#catalogo" className="btn btn-arco grande">Ver catálogo {Icone.seta}</a>
        {temWhats && <a href={linkWhats(whats, 'Olá! Quero fazer uma peça personalizada em 3D.')} target="_blank" rel="noreferrer" className="btn btn-vidro grande">{Icone.whats} Peça personalizada</a>}
      </div>
    </>
  )

  useEffect(() => {
    document.title = 'Duex 3D Store · Peças em impressão 3D'
  }, [])

  return (
    <>
      {/* ---------- HERO ---------- */}
      {heroItens.length > 0 ? (
        <HeroProdutos produtos={heroItens} texto={textoHero} />
      ) : (
        <HeroLogo texto={textoHero} />
      )}

      {/* ---------- FAIXA ---------- */}
      <div className="faixa" aria-hidden>
        <div className="faixa-trilho">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ['Decoração', 'Presentes', 'Chaveiros', 'Colecionáveis', 'Utilidades', 'Sob medida', 'Brindes', 'Personalizados'].map((t) => <span key={k + t} className="faixa-item">{t}</span>),
          )}
        </div>
      </div>

      {/* ---------- CATÁLOGO ---------- */}
      <Catalogo produtos={produtos} carregando={carregando && !vitrine} erro={!vitrine ? erro : ''} recarregar={recarregar} whats={whats} />

      {/* ---------- COMO FUNCIONA ---------- */}
      <Secao id="como-funciona" className="claro">
        <div className="secao-cab revelar">
          <span className="sobretitulo">Como funciona</span>
          <h2>Do clique à sua mão,<br />em quatro passos.</h2>
        </div>
        <ol className="passos">
          {[
            ['Escolha', 'Navegue pelo catálogo, escolha os produtos e as cores.'],
            ['Peça', 'Finalize o pedido aqui no site. Ele chega direto para nós.'],
            ['Combine', 'Falamos com você no WhatsApp para acertar pagamento, entrega e prazo.'],
            ['Receba', `A peça é impressa camada por camada${s.prazoPadrao ? ` (em ${s.prazoPadrao})` : ''} e vai até você.`],
          ].map(([t, d], i) => (
            <li key={t} className="revelar" style={{ transitionDelay: `${i * 80}ms` }}>
              <span className="passo-num">0{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
      </Secao>

      {/* ---------- PERSONALIZADO ---------- */}
      <Secao id="personalizado" className="personalizado">
        <div className="bento">
          <div className="bento-grande revelar">
            <div className="bento-brilho" aria-hidden />
            <span className="sobretitulo">Peça personalizada</span>
            <h2>Tem uma ideia?<br /><span className="texto-arco">A gente imprime.</span></h2>
            <p>Mande uma foto, um desenho ou só descreva o que você precisa. Ajudamos a transformar em peça: no tamanho, na cor e com o nome que você quiser.</p>
            {temWhats && <a className="btn btn-arco grande" href={linkWhats(whats, 'Olá! Tenho uma ideia de peça personalizada para imprimir em 3D:')} target="_blank" rel="noreferrer">{Icone.whats} Contar minha ideia</a>}
          </div>
          {[
            [ICONES.cor, 'Na cor que você quiser', 'Escolha entre as cores de filamento disponíveis, ou combine várias.'],
            [ICONES.medida, 'Do seu tamanho', 'Aumentamos, diminuímos ou ajustamos a peça para o seu espaço.'],
            [ICONES.presente, 'Presentes e brindes', 'Lembrancinhas, chaveiros e peças com nome para eventos e empresas.'],
            [ICONES.ferramenta, 'Utilidades e reposição', 'Suportes, organizadores e peças para consertar o que quebrou.'],
          ].map(([ic, t, d], i) => (
            <div key={t as string} className="bento-item revelar" style={{ transitionDelay: `${i * 70}ms` }}>
              <span className="bento-icone" aria-hidden>{ic}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </Secao>

      {/* ---------- SOBRE ---------- */}
      {s.sobre?.trim() && (
        <Secao id="sobre" className="sobre">
          <div className="sobre-grade revelar">
            <img src={LOGO} alt="" loading="lazy" />
            <div>
              <span className="sobretitulo">Sobre a Duex</span>
              <p className="sobre-texto">{s.sobre}</p>
            </div>
          </div>
        </Secao>
      )}

      {/* ---------- DÚVIDAS ---------- */}
      <Secao id="duvidas" className="claro duvidas">
        <div className="duvidas-grade">
          <div className="secao-cab revelar">
            <h2>Pergunta.<br />A gente responde.</h2>
            {temWhats && <a className="btn btn-escuro" href={linkWhats(whats, 'Olá! Tenho uma dúvida:')} target="_blank" rel="noreferrer">{Icone.whats} Outra dúvida? Chama a gente</a>}
          </div>
          <div className="faq revelar">
            {[
              ['Como faço um pedido?', 'Coloque os produtos no carrinho e clique em "Finalizar pedido". Depois é só enviar a mensagem pronta no WhatsApp: combinamos tudo por lá.'],
              ['Qual o prazo de produção?', s.prazoPadrao ? `Em geral, ${s.prazoPadrao}. Cada produto mostra o prazo na página dele, e confirmamos no WhatsApp conforme a fila de impressão.` : 'Depende do tamanho da peça e da fila de impressão. Cada produto mostra o prazo na página dele, e confirmamos no WhatsApp.'],
              ['Como funciona a entrega?', s.entrega ? `${s.entrega}. O valor do frete, quando houver, é combinado no WhatsApp.` : 'Você pode retirar ou receber em casa. O valor do frete, quando houver, é combinado no WhatsApp.'],
              ['Quais as formas de pagamento?', s.pagamento ? `${s.pagamento}.` : 'Combinamos a forma de pagamento pelo WhatsApp depois do pedido.'],
              ['Posso escolher a cor?', 'Sim! Nos produtos com cores disponíveis você escolhe na página. Quer outra cor? Escreva nas observações do pedido.'],
              ['Vocês fazem peças personalizadas?', 'Fazemos. Envie sua ideia pelo WhatsApp (foto, desenho ou medida) e respondemos com o orçamento.'],
              ['O que é impressão 3D?', 'A impressora derrete um fio de plástico (filamento) e constrói a peça camada por camada, a partir de um modelo digital. Por isso dá para fazer formas únicas e personalizadas.'],
            ].map(([p, r]) => (
              <details key={p}>
                <summary>{p}<span aria-hidden>+</span></summary>
                <p>{r}</p>
              </details>
            ))}
          </div>
        </div>
      </Secao>

      {/* ---------- CTA FINAL ---------- */}
      <Secao className="cta-final">
        <div className="cta-caixa revelar">
          <div className="hero-brilho" aria-hidden><span /><span /><span /></div>
          <h2>Sua ideia,<br /><span className="texto-arco">impressa.</span></h2>
          <p>Escolha no catálogo ou peça do seu jeito.</p>
          <div className="hero-ctas centro">
            <a href="/#catalogo" className="btn btn-claro grande">Ver catálogo {Icone.seta}</a>
            {temWhats && <a href={linkWhats(whats, 'Olá! Vim pelo site da Duex 3D.')} target="_blank" rel="noreferrer" className="btn btn-vidro grande">{Icone.whats} WhatsApp</a>}
          </div>
        </div>
      </Secao>
    </>
  )
}

const ICONES = {
  cor: <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9" /><circle cx="8.5" cy="10" r="1.3" /><circle cx="12" cy="7.5" r="1.3" /><circle cx="15.5" cy="10" r="1.3" /><path d="M12 21a3 3 0 0 1 0-6h1.5a2.5 2.5 0 0 0 0-5" /></svg>,
  medida: <svg viewBox="0 0 24 24" aria-hidden><path d="M3 17 17 3l4 4L7 21z" /><path d="m7 13 2 2M10 10l2 2M13 7l2 2" /></svg>,
  presente: <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="8" width="18" height="5" rx="1" /><path d="M5 13v8h14v-8M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z" /></svg>,
  ferramenta: <svg viewBox="0 0 24 24" aria-hidden><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z" /></svg>,
}

/** hero quando ainda não há produtos publicados: a logo grande, com brilho rosa e movimento ao rolar */
function HeroLogo({ texto }: { texto: React.ReactNode }) {
  const logo = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const f = () => {
      raf = 0
      const y = Math.min(scrollY, innerHeight)
      if (logo.current) logo.current.style.transform = `translateY(${(y * 0.35).toFixed(1)}px) scale(${(1 - y / innerHeight * 0.15).toFixed(3)})`
      if (logo.current) logo.current.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.8)))
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(f) }
    addEventListener('scroll', pedir, { passive: true })
    return () => { removeEventListener('scroll', pedir); cancelAnimationFrame(raf) }
  }, [])
  return (
    <section className="hero-logo-sec">
      <div className="hero-fundo" aria-hidden />
      <div ref={logo} className="hero-logo-grande"><img src={LOGO} alt="Duex 3D Store" fetchPriority="high" /></div>
      <div className="hp-texto estatico-texto">{texto}</div>
    </section>
  )
}

function Catalogo({ produtos, carregando, erro, recarregar, whats }: { produtos: Produto[]; carregando: boolean; erro: string; recarregar: () => void; whats?: string }) {
  const [busca, setBusca] = useState('')
  const [cat, setCat] = useState('')
  const [ordem, setOrdem] = useState<Ordem>('destaques')
  const cats = useMemo(() => [...new Set(produtos.map((p) => p.categoria).filter(Boolean))].sort(), [produtos])
  const norm = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const lista = useMemo(() => {
    const b = norm(busca.trim())
    const l = produtos.filter((p) => (!cat || p.categoria === cat) && (!b || norm(`${p.nome} ${p.categoria} ${p.descricao}`).includes(b)) && (ordem !== 'promo' || temPromo(p)))
    const ord: Record<Ordem, (a: Produto, b: Produto) => number> = {
      destaques: (a, b) => Number(b.destaque) - Number(a.destaque) || a.ordem - b.ordem || a.nome.localeCompare(b.nome),
      menor: (a, b) => precoFinal(a) - precoFinal(b),
      maior: (a, b) => precoFinal(b) - precoFinal(a),
      az: (a, b) => a.nome.localeCompare(b.nome),
      promo: (a, b) => b.preco / Math.max(precoFinal(b), 0.01) - a.preco / Math.max(precoFinal(a), 0.01),
    }
    return l.sort(ord[ordem])
  }, [produtos, busca, cat, ordem])
  const temPromos = produtos.some(temPromo)
  // sem busca e sem categoria escolhida: mostra o catálogo dividido por categoria
  const agrupar = !busca.trim() && !cat && (ordem === 'destaques' || ordem === 'az')
  const grupos = useMemo(() => {
    const m = new Map<string, Produto[]>()
    for (const p of lista) {
      const c = p.categoria.trim() || 'Outros'
      m.set(c, [...(m.get(c) ?? []), p])
    }
    return [...m.entries()].sort((a, b) => (a[0] === 'Outros' ? 1 : b[0] === 'Outros' ? -1 : a[0].localeCompare(b[0])))
  }, [lista])

  return (
    <Secao id="catalogo" className="catalogo">
      <div className="secao-cab revelar">
        <span className="sobretitulo">Catálogo</span>
        <h2>Escolha a sua <span className="texto-arco">peça.</span></h2>
      </div>

      {produtos.length > 0 && (
        <div className="filtros">
          <label className="busca">
            {/* ícone decorativo */}
            {Icone.busca}
            <input type="search" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produto" />
          </label>
          <div className="chips" role="tablist" aria-label="Categorias">
            <button role="tab" aria-selected={!cat} className={!cat ? 'ativo' : ''} onClick={() => setCat('')}>Tudo</button>
            {cats.map((c) => <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? 'ativo' : ''} onClick={() => setCat(cat === c ? '' : c)}>{c}</button>)}
          </div>
          <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar">
            {Object.entries(ORDENS).filter(([k]) => k !== 'promo' || temPromos).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </div>
      )}

      {carregando ? (
        <div className="grade-produtos">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="card-esqueleto" />)}</div>
      ) : erro ? (
        <div className="aviso-vazio">
          <p>{erro}</p>
          <button className="btn btn-sec" onClick={recarregar}>Tentar de novo</button>
        </div>
      ) : produtos.length === 0 ? (
        <div className="aviso-vazio">
          <img src={LOGO_MARCA} alt="" />
          <h3>Catálogo em montagem</h3>
          <p>Estamos preparando as fotos dos produtos. Enquanto isso, chame a gente e conte o que você procura.</p>
          {numeroWhats(whats) && <a className="btn btn-arco" href={linkWhats(whats, 'Olá! Vim pelo site e queria ver os produtos disponíveis.')} target="_blank" rel="noreferrer">{Icone.whats} Falar no WhatsApp</a>}
        </div>
      ) : lista.length === 0 ? (
        <div className="aviso-vazio">
          <p>Nenhum produto encontrado{busca ? ` para "${busca}"` : ''}.</p>
          <button className="btn btn-sec" onClick={() => { setBusca(''); setCat(''); setOrdem('destaques') }}>Limpar filtros</button>
        </div>
      ) : (
        <>
          <p className="contagem mudo">{lista.length} {lista.length === 1 ? 'produto' : 'produtos'}{agrupar && grupos.length > 1 ? ` em ${grupos.length} categorias` : ''}</p>
          {agrupar && grupos.length > 1 ? (
            grupos.map(([c, ps]) => (
              <div key={c} className="grupo-cat" id={'cat-' + c.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}>
                <div className="grupo-cat-cab">
                  <h3>{c}</h3>
                  <span className="mudo">{ps.length} {ps.length === 1 ? 'produto' : 'produtos'}</span>
                  {c !== 'Outros' && <button className="ver-todos" onClick={() => setCat(c)}>Ver só {c} {Icone.seta}</button>}
                </div>
                <div className="grade-produtos">{ps.map((p, i) => <CardProduto key={p.id} p={p} prioridade={i < 4} />)}</div>
              </div>
            ))
          ) : (
            <div className="grade-produtos">{lista.map((p, i) => <CardProduto key={p.id} p={p} prioridade={i < 4} />)}</div>
          )}
        </>
      )}
    </Secao>
  )
}
