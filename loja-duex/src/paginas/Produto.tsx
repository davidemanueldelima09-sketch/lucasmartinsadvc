import { useEffect, useRef, useState } from 'react'
import { useNavegar, useVitrine } from '../App'
import { useCarrinho } from '../carrinho'
import { CardProduto, Foto, Icone, Preco, Quantidade } from '../componentes'
import { aceitaTexto, brl, linkOrcamento, linkWhats, listaCores, numeroWhats, precoFinal, semValor, tomDaCor } from '../api'

export default function PaginaProduto({ id }: { id: string }) {
  const { vitrine, carregando } = useVitrine()
  const { adicionar } = useCarrinho()
  const navegar = useNavegar()
  const p = vitrine?.produtos.find((x) => x.id === id)
  const [foto, setFoto] = useState(0)
  const [cor, setCor] = useState('')
  const [texto, setTexto] = useState('')
  const [qtd, setQtd] = useState(1)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const galeria = useRef<HTMLDivElement>(null)
  const s = vitrine?.loja.site ?? {}

  useEffect(() => { document.title = `${p?.nome ?? 'Peça'} | Duex 3D Store` }, [p])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 2200); return () => clearTimeout(t) }, [aviso])

  if (!p) {
    if (carregando) return <div className="pagina"><div className="produto"><div className="esqueleto" /></div></div>
    return <div className="pagina vazio"><h1>Peça não encontrada</h1><p>Ela pode ter saído do catálogo.</p><a className="btn ouro" href="/catalogo">Ver catálogo</a></div>
  }

  const cores = listaCores(p)
  const fotos = p.fotos.length ? p.fotos : ['']
  const demais = (vitrine?.produtos ?? []).filter((x) => x.id !== p.id)
  const outros = [...demais].sort((a, b) => Number(b.categoria === p.categoria) - Number(a.categoria === p.categoria)).slice(0, 4)
  const detalhes = [['Produção', p.prazo || s.prazoPadrao], ['Entrega', s.entrega], ['Pagamento', s.pagamento]].filter(([, v]) => v?.trim())

  const irPara = (i: number) => {
    setFoto(i)
    galeria.current?.scrollTo({ left: galeria.current.clientWidth * i, behavior: 'smooth' })
  }
  const adicionarPeca = (ir: boolean) => {
    if (cores.length && !cor) {
      setErro('Escolha uma cor para continuar.')
      document.getElementById('cores')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    adicionar(p.id, qtd, cor, texto.trim())
    if (ir) navegar('/pedido')
    else setAviso('Adicionado ao pedido')
  }
  const compartilhar = async () => {
    try {
      if (navigator.share) await navigator.share({ title: p.nome, url: location.href })
      else { await navigator.clipboard.writeText(location.href); setAviso('Link copiado') }
    } catch { /* a pessoa fechou a janela de compartilhar */ }
  }

  return (
    <div className="pagina">
      <a className="voltar" href="/catalogo">{Icone.voltar} Catálogo</a>
      <div className="produto">
        <div className="galeria">
          <div className="galeria-trilho" ref={galeria} onScroll={(e) => setFoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} tabIndex={fotos.length > 1 ? 0 : -1}>
            {fotos.map((f, i) => <div key={i}><Foto src={f} alt={fotos.length > 1 ? `${p.nome}, foto ${i + 1}` : p.nome} prioridade={i === 0} /></div>)}
          </div>
          {fotos.length > 1 && <div className="miniaturas">{fotos.map((f, i) => <button key={i} aria-current={i === foto} onClick={() => irPara(i)} aria-label={`Ver foto ${i + 1}`}><Foto src={f} alt="" /></button>)}</div>}
        </div>

        <div className="produto-info">
          <h1>{p.nome}</h1>
          <Preco p={p} />
          {p.descricao && <p className="descricao">{p.descricao}</p>}

          {cores.length > 0 && (
            <fieldset className="campo" id="cores">
              <legend>Cor</legend>
              <div className="opcoes">
                {cores.map((c) => <label key={c}><input type="radio" name="cor" checked={c === cor} onChange={() => { setCor(c); setErro('') }} />{tomDaCor(c) && <i style={{ background: tomDaCor(c) }} />}{c}</label>)}
              </div>
              {erro && <p className="erro" role="alert">{erro}</p>}
            </fieldset>
          )}
          {aceitaTexto(p) && (
            <label className="campo"><span>Nome ou texto na peça <small>opcional</small></span><input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={40} placeholder="Ex.: Matheus" autoComplete="off" /></label>
          )}
          <div className="campo"><span>Quantidade</span><Quantidade valor={qtd} mudar={setQtd} /></div>

          <div className="acoes">
            {semValor(p) ? <a className="btn ouro" href={linkOrcamento(s.whatsapp, p, ` (${qtd}×${cor ? `, cor ${cor}` : ''}${texto.trim() ? `, texto ${texto.trim()}` : ''})`)} target="_blank" rel="noreferrer">{Icone.whats} Pedir valor no WhatsApp</a> : <>
            <button className="btn ouro" onClick={() => adicionarPeca(true)}>Pedir agora, {brl(precoFinal(p) * qtd)}</button>
            <button className="btn linha" onClick={() => adicionarPeca(false)}>Adicionar ao pedido</button></>}
          </div>

          {detalhes.length > 0 && <dl>{detalhes.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>}
          <div className="extras">
            {numeroWhats(s.whatsapp) && <a href={linkWhats(s.whatsapp, `Olá! Tenho uma dúvida sobre "${p.nome}": ${location.href}`)} target="_blank" rel="noreferrer">{Icone.whats} Tirar dúvida</a>}
            <button onClick={compartilhar}>{Icone.compartilhar} Compartilhar</button>
          </div>
        </div>
      </div>
      {outros.length > 0 && <section className="outros"><h2>Outras peças</h2><div className="grade">{outros.map((x) => <CardProduto key={x.id} p={x} />)}</div></section>}
      {aviso && <div className="toast" role="status">{Icone.check} {aviso}</div>}
    </div>
  )
}
