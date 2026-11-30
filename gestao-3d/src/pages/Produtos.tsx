import { useMemo, useState } from 'react'
import { useDB, uid, salvar, remover } from '../store'
import { custoProducao, precoSugerido } from '../calc'
import type { Produto } from '../types'
import { Cabecalho, Campo, Modal, Num, R$, pct, Vazio, confirmar } from '../ui'

export default function Produtos() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Produto | null>(null)
  const [busca, setBusca] = useState('')

  const novo = (): Produto => ({
    id: uid(), nome: '', categoria: '', filamentoId: db.filamentos[0]?.id ?? '',
    gramas: 0, horas: 0, minutosTrabalho: 0, extras: 0, preco: 0,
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
                    const f = db.filamentos.find((x) => x.id === p.filamentoId)
                    const c = custoProducao(db.config, f, p).total
                    const lucro = p.preco - c
                    return (
                      <tr key={p.id} className="clicavel" onClick={() => setEditando(p)}>
                        <td><strong>{p.nome}</strong>{p.categoria && <small className="bloco mudo">{p.categoria}</small>}</td>
                        <td>{f ? `${f.material} ${f.cor}` : <span className="mudo">—</span>}</td>
                        <td className="n">{p.gramas} g · {String(p.horas).replace('.', ',')} h</td>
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
  const [margem, setMargem] = useState(db.config.margemPadraoPct)
  const set = (c: Partial<Produto>) => setP((x) => ({ ...x, ...c }))
  const f = db.filamentos.find((x) => x.id === p.filamentoId)
  const c = custoProducao(db.config, f, p)
  const sugerido = precoSugerido(c.total, margem)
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
        <Campo label="Filamento" dica={db.filamentos.length ? undefined : 'Cadastre filamentos para calcular o material'}>
          <select value={p.filamentoId} onChange={(e) => set({ filamentoId: e.target.value })}>
            <option value="">—</option>
            {db.filamentos.map((x) => <option key={x.id} value={x.id}>{x.material} {x.cor} ({R$(x.precoKg)}/kg)</option>)}
          </select>
        </Campo>
        <Campo label="Peso da peça (g)" dica="Como o fatiador mostra, com suportes"><Num value={p.gramas} onChange={(n) => set({ gramas: n })} /></Campo>
        <Campo label="Tempo de impressão (h)" dica="Ex.: 2h30 = 2,5"><Num value={p.horas} onChange={(n) => set({ horas: n })} /></Campo>
        <Campo label="Acabamento (min)" dica="Tirar suporte, lixar, pintar, montar"><Num value={p.minutosTrabalho} onChange={(n) => set({ minutosTrabalho: n })} /></Campo>
        <Campo label="Extras por unidade (R$)" dica="Embalagem, ímã, argola, tinta…"><Num value={p.extras} onChange={(n) => set({ extras: n })} /></Campo>
      </div>

      <div className="calculadora">
        <div>
          <h4>Custo por unidade</h4>
          <dl className="cascata">
            <div><dt>Filamento</dt><dd>{R$(c.material)}</dd></div>
            <div><dt>Energia</dt><dd>{R$(c.energia)}</dd></div>
            <div><dt>Desgaste da máquina</dt><dd>{R$(c.maquina)}</dd></div>
            <div><dt>Falhas ({db.config.taxaFalhaPct}%)</dt><dd>{R$(c.falha)}</dd></div>
            <div><dt>Mão de obra</dt><dd>{R$(c.trabalho)}</dd></div>
            <div><dt>Extras</dt><dd>{R$(c.extras)}</dd></div>
            <div className="total"><dt>Custo total</dt><dd>{R$(c.total)}</dd></div>
          </dl>
        </div>
        <div>
          <h4>Preço sugerido</h4>
          <label className="campo">
            <span>Lucro desejado: {margem}% do preço</span>
            <input type="range" min={0} max={80} value={margem} onChange={(e) => setMargem(Number(e.target.value))} />
          </label>
          <table className="tabela compacta">
            <thead><tr><th>Canal</th><th className="n">Preço</th><th /></tr></thead>
            <tbody>
              <tr>
                <td>Sem taxas</td><td className="n">{R$(sugerido)}</td>
                <td><button className="btn mini" disabled={!Number.isFinite(sugerido)} onClick={() => set({ preco: Math.ceil(sugerido) })}>Usar</button></td>
              </tr>
              {db.canais.filter((k) => k.taxaPct || k.taxaFixa).map((k) => {
                const s = precoSugerido(c.total, margem, k)
                return <tr key={k.id}><td>{k.nome}</td><td className="n">{R$(s)}</td><td /></tr>
              })}
            </tbody>
          </table>
          <Campo label="Preço de venda (R$)">
            <Num value={p.preco} onChange={(n) => set({ preco: n })} />
          </Campo>
          {p.preco > 0 && (
            <p className={'nota ' + (p.preco - c.total < 0 ? 'ruim' : '')}>
              Lucro por unidade (sem taxas): <strong>{R$(p.preco - c.total)}</strong> ({pct((p.preco - c.total) / p.preco)})
            </p>
          )}
        </div>
      </div>
    </Modal>
  )
}
