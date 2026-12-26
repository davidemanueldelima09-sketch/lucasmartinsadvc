import { useEffect, useMemo, useState } from 'react'
import { useVitrine } from '../App'
import { CardProduto, Icone } from '../componentes'
import { precoFinal, semAcento, semValor, temPromo, type Produto } from '../api'

const ORDENS = { destaques: 'Destaques primeiro', menor: 'Menor preço', maior: 'Maior preço', az: 'Nome, de A a Z' } as const
type Ordem = keyof typeof ORDENS

export default function Catalogo() {
  const { vitrine, carregando, erro, recarregar } = useVitrine()
  const produtos = useMemo(() => vitrine?.produtos ?? [], [vitrine])
  const inicial = new URLSearchParams(location.search)
  const [busca, setBusca] = useState('')
  const [cat, setCat] = useState(inicial.get('categoria') || '')
  const [promo, setPromo] = useState(false)
  const [ordem, setOrdem] = useState<Ordem>('destaques')
  useEffect(() => { document.title = 'Catálogo | Duex 3D Store' }, [])

  const cats = useMemo(() => [...new Set(produtos.map((p) => p.categoria.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [produtos])
  const lista = useMemo(() => {
    const b = semAcento(busca.trim())
    const ord: Record<Ordem, (a: Produto, b: Produto) => number> = {
      destaques: (a, b) => Number(b.destaque) - Number(a.destaque) || a.ordem - b.ordem || a.nome.localeCompare(b.nome),
      menor: (a, b) => Number(semValor(a)) - Number(semValor(b)) || precoFinal(a) - precoFinal(b),
      maior: (a, b) => precoFinal(b) - precoFinal(a),
      az: (a, b) => a.nome.localeCompare(b.nome),
    }
    return produtos
      .filter((p) => (!cat || p.categoria.trim() === cat) && (!promo || temPromo(p)) && (!b || semAcento(`${p.nome} ${p.categoria} ${p.descricao}`).includes(b)))
      .sort(ord[ordem])
  }, [produtos, busca, cat, promo, ordem])
  const limpar = () => { setBusca(''); setCat(''); setPromo(false) }

  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Catálogo</h1><p>Tudo aqui é impresso depois que você pede.</p></div>

      {produtos.length > 1 && (
        <div className="filtros">
          <label className="busca">{Icone.busca}<input type="search" placeholder="Buscar peça" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar peça" /></label>
          <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar">{Object.entries(ORDENS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          {(cats.length > 1 || produtos.some(temPromo)) && (
            <div className="chips">
              <button aria-pressed={!cat && !promo} onClick={() => { setCat(''); setPromo(false) }}>Tudo</button>
              {produtos.some(temPromo) && <button aria-pressed={promo} onClick={() => setPromo(!promo)}>Com desconto</button>}
              {cats.length > 1 && cats.map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(cat === c ? '' : c)}>{c}</button>)}
            </div>
          )}
        </div>
      )}

      {carregando && !vitrine ? (
        <div className="grade" aria-busy="true">{Array.from({ length: 8 }, (_, i) => <div key={i} className="esqueleto" />)}</div>
      ) : !vitrine ? (
        <div className="vazio"><h2>Não deu para carregar o catálogo</h2><p>{erro}</p><button className="btn linha" onClick={recarregar}>Tentar de novo</button></div>
      ) : produtos.length === 0 ? (
        <div className="vazio"><h2>O catálogo está sendo montado</h2><p>Enquanto isso, conte o que você quer imprimir.</p><a className="btn ouro" href="/personalizar">Personalizar uma peça</a></div>
      ) : lista.length === 0 ? (
        <div className="vazio"><h2>Nada encontrado{busca && ` para “${busca}”`}</h2><p>Tente outra palavra ou peça sob medida.</p><div className="acoes"><button className="btn linha" onClick={limpar}>Limpar busca</button><a className="btn ouro" href="/personalizar">Personalizar uma peça</a></div></div>
      ) : (
        <div className="grade">
          {lista.map((p, i) => <CardProduto key={p.id} p={p} prioridade={i < 4} />)}
          <a className="card-ideia" href="/personalizar"><strong>Não achou o que queria?</strong><span>Mande sua ideia e a gente vê como imprimir.</span><span className="btn preto pequeno">Personalizar</span></a>
        </div>
      )}
    </div>
  )
}
