import { useEffect, useMemo, useState } from 'react'
import { useVitrine } from '../App'
import { CardProduto, Foto, Icone, Preco, Secao } from '../componentes'
import { linkProduto, linkWhats, numeroWhats, precoFinal, temPromo, type Produto } from '../api'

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
  const vitrineHero = (destaques.length ? destaques : produtos).filter((p) => p.fotos[0]).slice(0, 3)

  useEffect(() => {
    document.title = 'Duex 3D Store · Peças em impressão 3D'
  }, [])

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="hero">
        <div className="hero-brilho" aria-hidden><span /><span /><span /></div>
        <div className="hero-camadas" aria-hidden />
        <div className="hero-grade">
          <div className="hero-texto">
            <span className="etiqueta-hero"><i aria-hidden /> Impressão 3D sob encomenda</span>
            <h1><TituloArco texto={s.titulo?.trim() || 'Ideias que saem da impressora.'} /></h1>
            <p className="hero-sub">{s.subtitulo?.trim() || 'Peças em 3D feitas camada por camada, nas cores que você escolher. Decoração, presentes, utilidades e projetos sob medida.'}</p>
            <div className="hero-ctas">
              <a href="/#catalogo" className="btn btn-arco grande">Ver catálogo {Icone.seta}</a>
              {temWhats && <a href={linkWhats(whats, 'Olá! Quero fazer uma peça personalizada em 3D.')} target="_blank" rel="noreferrer" className="btn btn-vidro grande">{Icone.whats} Peça personalizada</a>}
            </div>
            <ul className="hero-chips">
              <li>Várias cores</li>
              <li>Feito sob encomenda</li>
              <li>Personalizável</li>
              {s.entrega && <li>{s.entrega.length > 34 ? 'Entrega combinada' : s.entrega}</li>}
            </ul>
          </div>
          <div className="hero-visual">
            {vitrineHero.length >= 2 ? (
              <div className="hero-cartas">
                {vitrineHero.map((p, i) => (
                  <a key={p.id} href={linkProduto(p)} className={'hero-carta c' + i}>
                    <Foto src={p.fotos[0]} alt={p.nome} prioridade />
                    <div className="hero-carta-info"><span>{p.nome}</span><Preco p={p} /></div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="hero-logo">
                <div className="anel" aria-hidden />
                <img src="/img/logo-duex-1100.webp" alt="Duex 3D Store" fetchPriority="high" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- FAIXA ---------- */}
      <div className="faixa" aria-hidden>
        <div className="faixa-trilho">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>Decoração ✦ Presentes ✦ Chaveiros ✦ Colecionáveis ✦ Utilidades ✦ Peças sob medida ✦ Brindes ✦ Personalizados ✦&nbsp;</span>
          ))}
        </div>
      </div>

      {/* ---------- DESTAQUES ---------- */}
      {destaques.length > 0 && (
        <Secao id="destaques" className="destaques">
          <div className="secao-cab revelar">
            <span className="sobretitulo">Destaques</span>
            <h2>Os queridinhos da <span className="texto-arco">vitrine</span></h2>
          </div>
          <div className="trilho-destaques">
            {destaques.map((p) => <CartaoDestaque key={p.id} p={p} />)}
          </div>
        </Secao>
      )}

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
            ['🎨', 'Na cor que você quiser', 'Escolha entre as cores de filamento disponíveis, ou combine várias.'],
            ['📐', 'Do seu tamanho', 'Aumentamos, diminuímos ou ajustamos a peça para o seu espaço.'],
            ['🎁', 'Presentes e brindes', 'Lembrancinhas, chaveiros e peças com nome para eventos e empresas.'],
            ['🛠️', 'Utilidades e reposição', 'Suportes, organizadores e peças para consertar o que quebrou.'],
          ].map(([ic, t, d], i) => (
            <div key={t} className="bento-item revelar" style={{ transitionDelay: `${i * 70}ms` }}>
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
            <img src="/img/logo-duex-1100.webp" alt="" loading="lazy" />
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

function CartaoDestaque({ p }: { p: Produto }) {
  return (
    <a href={linkProduto(p)} className="cartao-destaque revelar">
      <Foto src={p.fotos[0]} alt={p.nome} />
      <div className="cd-info">
        {p.categoria && <span className="card-cat">{p.categoria}</span>}
        <h3>{p.nome}</h3>
        <Preco p={p} />
        <span className="cd-ver">Ver produto {Icone.seta}</span>
      </div>
    </a>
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
          <img src="/img/logo-duex-marca-480.webp" alt="" />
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
          <p className="contagem mudo">{lista.length} {lista.length === 1 ? 'produto' : 'produtos'}</p>
          <div className="grade-produtos">{lista.map((p, i) => <CardProduto key={p.id} p={p} prioridade={i < 4} />)}</div>
        </>
      )}
    </Secao>
  )
}
