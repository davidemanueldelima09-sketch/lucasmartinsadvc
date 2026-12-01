import { useMemo, useState } from 'react'
import { useDB, uid, salvar, remover } from '../store'
import { custoProducao, pesoTotal, nomeMateriais, SITE_PRODUTO_VAZIO } from '../calc'
import PainelCalculo from '../PainelCalculo'
import CamposPeca from '../CamposPeca'
import type { Produto } from '../types'
import { Cabecalho, Campo, Modal, R$, pct, Vazio, confirmar } from '../ui'
import Ajuda from '../Ajuda'

export default function Produtos() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Produto | null>(null)
  const [busca, setBusca] = useState('')

  const novo = (): Produto => ({
    id: uid(), nome: '', categoria: '', materiais: db.filamentos[0] ? [{ filamentoId: db.filamentos[0].id, gramas: 0 }] : [],
    impressoraId: db.impressoras[0]?.id ?? '', horas: 0, minutosTrabalho: 0, insumos: [], extras: 0, preco: 0, site: { ...SITE_PRODUTO_VAZIO },
  })

  const vendidos = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of db.vendas) if (v.status !== 'cancelado' && v.status !== 'orcamento') for (const i of v.itens) if (i.produtoId) m.set(i.produtoId, (m.get(i.produtoId) ?? 0) + i.qtd)
    return m
  }, [db.vendas])

  const lista = db.produtos
    .filter((p) => `${p.nome} ${p.categoria}`.toLowerCase().includes(busca.trim().toLowerCase()))
    .sort((a, b) => a.nome.localeCompare(b.nome))

  return (
    <>
      <Cabecalho titulo="Produtos" sub="Catálogo com custo real e preço sugerido">
        <button className="btn primario" onClick={() => setEditando(novo())}>+ Novo produto</button>
      </Cabecalho>
      <Ajuda pagina="produtos" />

      {db.produtos.length === 0 ? (
        <Vazio
          titulo="Catálogo vazio"
          texto="Cadastre uma peça com o peso e o tempo que o fatiador mostra. O sistema calcula o custo (filamento, energia, máquina, falhas e acabamento) e sugere o preço para cada canal."
          acao={<button className="btn primario" onClick={() => setEditando(novo())}>Cadastrar produto</button>}
        />
      ) : (
        <>
          <div className="filtros">
            <input type="search" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className="cartao sem-pad">
            <div className="rolagem">
              <table className="tabela">
                <thead>
                  <tr><th>Produto</th><th>Filamento</th><th className="n">Peso / tempo</th><th className="n">Custo</th><th className="n">Preço</th><th className="n">Lucro un.</th><th className="n">Vendidos</th></tr>
                </thead>
                <tbody>
                  {lista.map((p) => {
                    const c = custoProducao(db, p).total
                    const nm = nomeMateriais(db, p.materiais)
                    const lucro = p.preco - c
                    return (
                      <tr key={p.id} className="clicavel" onClick={() => setEditando(p)}>
                        <td><strong>{p.nome}</strong>{p.categoria && <small className="bloco mudo">{p.categoria}</small>}</td>
                        <td>{nm || <span className="mudo">—</span>}{p.materiais.length > 1 && <small className="bloco mudo">{p.materiais.length} cores</small>}</td>
                        <td className="n">{pesoTotal(p.materiais)} g · {String(p.horas).replace('.', ',')} h</td>
                        <td className="n">{R$(c)}</td>
                        <td className="n">{R$(p.preco)}</td>
                        <td className={'n ' + (lucro < 0 ? 'ruim' : '')}>{R$(lucro)}<small> {pct(p.preco ? lucro / p.preco : 0)}</small></td>
                        <td className="n">{vendidos.get(p.id) ?? 0}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="nota">Lucro unitário sem taxas de canal. As taxas de cada canal aparecem ao abrir o produto.</p>
        </>
      )}

      {editando && (
        <FormProduto
          inicial={editando}
          onClose={() => setEditando(null)}
          onSalvar={(p) => {
            update((d) => salvar(d, 'produtos', p))
            setEditando(null)
          }}
          onExcluir={
            db.produtos.some((x) => x.id === editando.id)
              ? () => {
                  if (confirmar(`Excluir "${editando.nome}"? Vendas já registradas não são afetadas.`)) {
                    update((d) => remover(d, 'produtos', editando.id))
                    setEditando(null)
                  }
                }
              : undefined
          }
        />
      )}
    </>
  )
}

function FormProduto({ inicial, onClose, onSalvar, onExcluir }: { inicial: Produto; onClose: () => void; onSalvar: (p: Produto) => void; onExcluir?: () => void }) {
  const { db } = useDB()
  const [p, setP] = useState(inicial)
  const set = (c: Partial<Produto>) => setP((x) => ({ ...x, ...c }))
  const categorias = [...new Set(db.produtos.map((x) => x.categoria).filter(Boolean))]

  return (
    <Modal
      titulo={onExcluir ? 'Editar produto' : 'Novo produto'}
      onClose={onClose}
      rodape={
        <>
          {onExcluir && <button className="btn perigo" onClick={onExcluir}>Excluir</button>}
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!p.nome.trim()} onClick={() => onSalvar({ ...p, nome: p.nome.trim() })}>Salvar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label="Nome" largo><input value={p.nome} onChange={(e) => set({ nome: e.target.value })} placeholder="Ex.: Vaso geométrico M" autoFocus /></Campo>
        <Campo label="Categoria">
          <input value={p.categoria} onChange={(e) => set({ categoria: e.target.value })} list="cats" placeholder="Decoração, chaveiros…" />
          <datalist id="cats">{categorias.map((x) => <option key={x} value={x} />)}</datalist>
        </Campo>
      </div>
      <h4 className="secao">Produção (veja no fatiador)</h4>
      <CamposPeca valor={p} onChange={set} />

      <PainelCalculo param={p} preco={p.preco} setPreco={(n) => set({ preco: n })} />
    </Modal>
  )
}
