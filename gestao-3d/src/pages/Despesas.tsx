import { useMemo, useState } from 'react'
import { useDB, uid, hoje, salvar, remover } from '../store'
import { CATEGORIAS_DESPESA, CAT_FILAMENTO, CAT_INSUMO, despesaOperacional } from '../calc'
import type { Despesa } from '../types'
import { Cabecalho, Campo, Modal, Num, R$, dataBR, gramas, Vazio, confirmar } from '../ui'
import Ajuda from '../Ajuda'

export default function Despesas() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Despesa | null>(null)
  const [mes, setMes] = useState(hoje().slice(0, 7))
  const [cat, setCat] = useState('')

  const novo = (): Despesa => ({ id: uid(), data: hoje(), categoria: 'Energia', descricao: '', valor: 0 })
  const lista = useMemo(
    () => db.despesas.filter((d) => (!mes || d.data.startsWith(mes)) && (!cat || d.categoria === cat)).sort((a, b) => b.data.localeCompare(a.data)),
    [db.despesas, mes, cat],
  )
  const porCat = useMemo(() => {
    const m = new Map<string, number>()
    for (const d of db.despesas.filter((d) => !mes || d.data.startsWith(mes))) m.set(d.categoria, (m.get(d.categoria) ?? 0) + d.valor)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [db.despesas, mes])
  const total = lista.reduce((s, d) => s + d.valor, 0)
  const maxCat = Math.max(1, ...porCat.map((x) => x[1]))

  return (
    <>
      <Cabecalho titulo="Despesas" sub="Tudo o que sai do caixa">
        <button className="btn primario" onClick={() => setEditando(novo())}>+ Nova despesa</button>
      </Cabecalho>
      <Ajuda pagina="despesas" />
      <div className="filtros">
        <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês" />
        {mes && <button className="btn" onClick={() => setMes('')}>Todos os meses</button>}
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria">
          <option value="">Todas as categorias</option>
          {CATEGORIAS_DESPESA.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {db.despesas.length === 0 ? (
        <Vazio
          titulo="Nenhuma despesa registrada"
          texto="Registre conta de luz, peças de reposição (bico, PEI, correias), embalagens, anúncios, aluguel… Compras de filamento são lançadas em Filamentos."
          acao={<button className="btn primario" onClick={() => setEditando(novo())}>Registrar despesa</button>}
        />
      ) : (
        <div className="grade-desp">
          <div className="cartao sem-pad">
            <div className="rolagem">
              <table className="tabela">
                <thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th className="n">Valor</th></tr></thead>
                <tbody>
                  {lista.map((d) => (
                    <tr key={d.id} className="clicavel" onClick={() => setEditando(d)}>
                      <td>{dataBR(d.data)}</td>
                      <td>{d.categoria}{d.categoria === CAT_FILAMENTO && <small className="bloco mudo">estoque · {gramas(d.gramas || 0)}</small>}{d.categoria === CAT_INSUMO && <small className="bloco mudo">estoque · {d.qtd || 0} {db.insumos.find((i) => i.id === d.insumoId)?.unidade ?? 'un'}</small>}</td>
                      <td>{d.descricao || <span className="mudo">—</span>}</td>
                      <td className="n">{R$(d.valor)}</td>
                    </tr>
                  ))}
                  {lista.length === 0 && <tr><td colSpan={4} className="mudo">Nada neste filtro.</td></tr>}
                </tbody>
                <tfoot>
                  <tr><td colSpan={3}>Total <small className="mudo">· {R$(lista.filter(despesaOperacional).reduce((s, d) => s + d.valor, 0))} despesas do mês + {R$(lista.filter((d) => !despesaOperacional(d)).reduce((s, d) => s + d.valor, 0))} compras de estoque</small></td><td className="n">{R$(total)}</td></tr>
                </tfoot>
              </table>
            </div>
          </div>
          <div className="cartao">
            <h3>Por categoria</h3>
            {porCat.length ? (
              <ul className="barras-h">
                {porCat.map(([c, v]) => (
                  <li key={c}>
                    <div className="barras-h-rot"><span>{c}</span><strong>{R$(v)}</strong></div>
                    <div className="barras-h-trilho"><span style={{ width: `${(v / maxCat) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            ) : <p className="mudo">Sem despesas no período.</p>}
          </div>
        </div>
      )}

      {editando && <FormDespesa inicial={editando} onClose={() => setEditando(null)} existe={db.despesas.some((x) => x.id === editando.id)}
        onSalvar={(d) => { update((db) => salvar(db, 'despesas', d)); setEditando(null) }}
        onExcluir={() => {
          if (confirmar('Excluir esta despesa?')) { update((db) => remover(db, 'despesas', editando.id)); setEditando(null) }
        }} />}
    </>
  )
}

function FormDespesa({ inicial, existe, onClose, onSalvar, onExcluir }: { inicial: Despesa; existe: boolean; onClose: () => void; onSalvar: (d: Despesa) => void; onExcluir: () => void }) {
  const { db } = useDB()
  const [d, setD] = useState(inicial)
  const set = (c: Partial<Despesa>) => setD((x) => ({ ...x, ...c }))
  const ehFil = d.categoria === CAT_FILAMENTO
  const ehIns = d.categoria === CAT_INSUMO
  return (
    <Modal
      titulo={existe ? 'Editar despesa' : 'Nova despesa'}
      onClose={onClose}
      rodape={
        <>
          {existe && <button className="btn perigo" onClick={onExcluir}>Excluir</button>}
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!d.valor} onClick={() => onSalvar({ ...d, ...(ehFil ? {} : { filamentoId: undefined, gramas: undefined }), ...(ehIns ? {} : { insumoId: undefined, qtd: undefined }) })}>Salvar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label="Categoria">
          <select value={d.categoria} onChange={(e) => set({ categoria: e.target.value })}>
            {CATEGORIAS_DESPESA.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Campo>
        <Campo label="Valor (R$)"><Num value={d.valor} onChange={(n) => set({ valor: n })} autoFocus /></Campo>
        <Campo label="Data"><input type="date" value={d.data} onChange={(e) => set({ data: e.target.value })} /></Campo>
        <Campo label="Descrição"><input value={d.descricao} onChange={(e) => set({ descricao: e.target.value })} placeholder="Ex.: bico 0.4 + PEI" /></Campo>
        {ehFil && (
          <>
            <Campo label="Filamento">
              <select value={d.filamentoId ?? ''} onChange={(e) => set({ filamentoId: e.target.value || undefined })}>
                <option value="">—</option>
                {db.filamentos.map((f) => <option key={f.id} value={f.id}>{f.material} {f.cor}</option>)}
              </select>
            </Campo>
            <Campo label="Gramas compradas"><Num value={d.gramas ?? 0} onChange={(n) => set({ gramas: n })} /></Campo>
          </>
        )}
      </div>
      {ehIns && (
        <div className="form-grade" style={{ marginTop: 12 }}>
          <Campo label="Insumo">
            <select value={d.insumoId ?? ''} onChange={(e) => set({ insumoId: e.target.value || undefined })}>
              <option value="">—</option>
              {db.insumos.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
          </Campo>
          <Campo label="Quantidade comprada"><Num value={d.qtd ?? 0} onChange={(n) => set({ qtd: n })} /></Campo>
        </div>
      )}
      {(ehFil || ehIns) && <p className="nota">Compras de estoque não reduzem o lucro do mês; o custo é contado peça a peça nas vendas.</p>}
    </Modal>
  )
}
