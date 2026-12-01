import { useEffect, useRef, useState } from 'react'
import { useNavegar, useVitrine } from '../App'
import { useCarrinho } from '../carrinho'
import { CardProduto, Foto, Icone, Preco, Secao } from '../componentes'
import { brl, linkWhats, listaCores, numeroWhats, precoFinal, temPromo } from '../api'

export default function PaginaProduto({ id }: { id: string }) {
  const { vitrine, carregando } = useVitrine()
  const { adicionar, abrir } = useCarrinho()
  const navegar = useNavegar()
  const p = vitrine?.produtos.find((x) => x.id === id)
  const [foto, setFoto] = useState(0)
  const [cor, setCor] = useState('')
  const [qtd, setQtd] = useState(1)
  const [aviso, setAviso] = useState('')
  const [adicionado, setAdicionado] = useState(false)
  const galeria = useRef<HTMLDivElement>(null)
  const s = vitrine?.loja.site ?? {}

  useEffect(() => {
    document.title = p ? `${p.nome} · Duex 3D Store` : 'Produto · Duex 3D Store'
  }, [p])

  if (!p) {
    if (carregando && !vitrine) return <div className="pagina-produto carregando"><div className="card-esqueleto grande" /></div>
    return (
      <div className="pagina-produto nao-achou">
        <h1>Produto não encontrado</h1>
        <p className="mudo">Ele pode ter saído do catálogo.</p>
        <a className="btn btn-arco" href="/#catalogo">Ver catálogo</a>
      </div>
    )
  }

  const cores = listaCores(p)
  const fotos = p.fotos.length ? p.fotos : ['']
  const relacionados = (vitrine?.produtos ?? []).filter((x) => x.id !== p.id && (!p.categoria || x.categoria === p.categoria)).slice(0, 4)
  const outros = relacionados.length ? relacionados : (vitrine?.produtos ?? []).filter((x) => x.id !== p.id).slice(0, 4)
  const prazo = p.prazo || s.prazoPadrao

  const irPara = (i: number) => {
    setFoto(i)
    const g = galeria.current
    if (g) g.scrollTo({ left: g.clientWidth * i, behavior: 'smooth' })
  }
  const aoRolar = () => {
    const g = galeria.current
    if (g) setFoto(Math.round(g.scrollLeft / g.clientWidth))
  }
  const add = (comprar: boolean) => {
    if (cores.length && !cor) {
      setAviso('Escolha uma cor.')
      document.getElementById('cores')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setAviso('')
    adicionar(p.id, qtd, cor)
    if (comprar) abrir()
    else {
      setAdicionado(true)
      setTimeout(() => setAdicionado(false), 1800)
    }
  }
  const compartilhar = async () => {
    const url = location.href
    try {
      if (navigator.share) await navigator.share({ title: p.nome, text: `${p.nome} na Duex 3D Store`, url })
      else { await navigator.clipboard.writeText(url); setAviso('Link copiado!'); setTimeout(() => setAviso(''), 2000) }
    } catch { /* cancelado */ }
  }

  return (
    <>
      <div className="pagina-produto">
        <nav className="migalhas" aria-label="Você está em">
          <a href="/">Início</a> <span>/</span> <a href="/#catalogo">Catálogo</a>
          {p.categoria && <> <span>/</span> <span>{p.categoria}</span></>}
        </nav>
        <div className="produto-grade">
          <div className="produto-galeria">
            <div className="galeria-principal" ref={galeria} onScroll={aoRolar}>
              {fotos.map((f, i) => (
                <div key={i} className="galeria-slide"><Foto src={f} alt={`${p.nome}${fotos.length > 1 ? ` — foto ${i + 1}` : ''}`} prioridade={i === 0} /></div>
              ))}
            </div>
            {temPromo(p) && <span className="selo-promo grande">-{Math.round((1 - p.precoPromo / p.preco) * 100)}%</span>}
            {fotos.length > 1 && (
              <div className="galeria-miniaturas">
                {fotos.map((f, i) => (
                  <button key={i} className={i === foto ? 'ativa' : ''} onClick={() => irPara(i)} aria-label={`Ver foto ${i + 1}`}><Foto src={f} alt="" /></button>
                ))}
              </div>
            )}
          </div>

          <div className="produto-info">
            {p.categoria && <span className="card-cat">{p.categoria}</span>}
            <h1>{p.nome}</h1>
            <Preco p={p} grande />
            {temPromo(p) && <p className="economia">Você economiza {brl(p.preco - p.precoPromo)}</p>}

            {cores.length > 0 && (
              <div className="opcao" id="cores">
                <span className="opcao-rotulo">Cor{cor ? `: ${cor}` : ''}</span>
                <div className="cores">
                  {cores.map((c) => (
                    <button key={c} className={c === cor ? 'ativa' : ''} onClick={() => { setCor(c); setAviso('') }} aria-pressed={c === cor}>{c}</button>
                  ))}
                </div>
              </div>
            )}

            <div className="opcao">
              <span className="opcao-rotulo">Quantidade</span>
              <div className="qtd grande">
                <button onClick={() => setQtd(Math.max(1, qtd - 1))} aria-label="Diminuir">{Icone.menos}</button>
                <span aria-live="polite">{qtd}</span>
                <button onClick={() => setQtd(Math.min(200, qtd + 1))} aria-label="Aumentar">{Icone.mais}</button>
              </div>
            </div>

            {aviso && <p className={aviso.includes('copiado') ? 'ok-msg' : 'erro'} role="alert">{aviso}</p>}

            <div className="produto-botoes">
              <button className="btn btn-arco grande" onClick={() => add(true)}>Comprar · {brl(precoFinal(p) * qtd)}</button>
              <button className={'btn btn-sec grande' + (adicionado ? ' ok' : '')} onClick={() => add(false)}>{adicionado ? <>{Icone.check} Adicionado!</> : <>{Icone.carrinho} Adicionar ao carrinho</>}</button>
            </div>

            <ul className="produto-detalhes">
              {prazo && <li><b>Produção</b><span>{prazo}</span></li>}
              {s.entrega && <li><b>Entrega</b><span>{s.entrega}</span></li>}
              {s.pagamento && <li><b>Pagamento</b><span>{s.pagamento}</span></li>}
              <li><b>Como é feito</b><span>Impressão 3D sob encomenda, camada por camada</span></li>
            </ul>

            {p.descricao && (
              <div className="produto-descricao">
                <h2>Descrição</h2>
                <p>{p.descricao}</p>
              </div>
            )}

            <div className="produto-extra">
              {numeroWhats(s.whatsapp) && (
                <a href={linkWhats(s.whatsapp, `Olá! Tenho uma dúvida sobre o produto "${p.nome}": ${location.href}`)} target="_blank" rel="noreferrer" className="link-acao">{Icone.whats} Tirar dúvida no WhatsApp</a>
              )}
              <button className="link-acao" onClick={compartilhar}>{Icone.compartilhar} Compartilhar</button>
            </div>
          </div>
        </div>
      </div>

      {outros.length > 0 && (
        <Secao className="relacionados">
          <div className="secao-cab revelar"><h2>Você também pode gostar</h2></div>
          <div className="grade-produtos">{outros.map((x) => <CardProduto key={x.id} p={x} />)}</div>
          <div className="centro"><button className="btn btn-sec" onClick={() => navegar('/#catalogo')}>Ver catálogo completo</button></div>
        </Secao>
      )}
    </>
  )
}
