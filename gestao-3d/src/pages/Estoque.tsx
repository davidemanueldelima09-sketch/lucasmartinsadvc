import { useMemo, useState } from 'react'
import { useDB, uid, hoje, salvar, remover } from '../store'
import { CAT_INSUMO, consumoPeriodo, estoqueInsumo, estoqueFilamento, intervaloMes } from '../calc'
import type { Insumo } from '../types'
import { ListaFilamentos } from './Filamentos'
import { Cabecalho, Campo, Modal, Num, R$, gramas, mesLongo, Vazio, confirmar } from '../ui'
import Ajuda from '../Ajuda'

const ABAS = [
  { id: 'filamentos', nome: 'Filamentos' },
  { id: 'insumos', nome: 'Embalagens e insumos' },
  { id: 'consumo', nome: 'Consumo e gastos' },
] as const

export default function Estoque() {
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>(() => {
    try {
      return (sessionStorage.getItem('g3d:aba-estoque') as never) || 'filamentos'
    } catch {
      return 'filamentos'
    }
  })
  const trocar = (a: typeof aba) => {
    setAba(a)
    try { sessionStorage.setItem('g3d:aba-estoque', a) } catch { /* ignora */ }
  }
  return (
    <>
      <Cabecalho titulo="Estoque" sub="Filamentos, embalagens e tudo que é gasto para produzir" />
      <Ajuda pagina="estoque" />
      <div className="abas" role="tablist">
        {ABAS.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? 'ativa' : ''} onClick={() => trocar(a.id)}>{a.nome}</button>
        ))}
      </div>
      {aba === 'filamentos' && <ListaFilamentos />}
      {aba === 'insumos' && <ListaInsumos />}
      {aba === 'consumo' && <Consumo />}
    </>
  )
}

/* ---------- insumos ---------- */
const CATS_INSUMO = ['Embalagem', 'Acessório (ímã, argola, parafuso…)', 'Tinta / acabamento', 'Resina', 'Outro']
const UNIDADES = ['un', 'm', 'cm', 'ml', 'g', 'folha', 'par']

function ListaInsumos() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Insumo | null>(null)
  const [comprando, setComprando] = useState<Insumo | null>(null)
  const novo = (): Insumo => ({ id: uid(), nome: '', categoria: 'Embalagem', unidade: 'un', precoUnit: 0, estoqueInicial: 0, minimo: 0 })
  const valor = db.insumos.reduce((s, i) => s + Math.max(0, estoqueInsumo(db, i)) * i.precoUnit, 0)
  const grupos = CATS_INSUMO.map((c) => ({ c, itens: db.insumos.filter((i) => (CATS_INSUMO.includes(i.categoria) ? i.categoria : 'Outro') === c) })).filter((g) => g.itens.length)

  return (
    <>
      <div className="sub-cab">
        <p className="mudo">{db.insumos.length ? `${db.insumos.length} itens · estoque avaliado em ${R$(valor)}` : 'Caixas, saquinhos, etiquetas, ímãs, argolas, tintas…'}</p>
        <button className="btn primario" onClick={() => setEditando(novo())}>+ Novo insumo</button>
      </div>
      {db.insumos.length === 0 ? (
        <Vazio
          titulo="Nenhum insumo cadastrado"
          texto="Cadastre embalagens e materiais com o preço de cada unidade. Depois, no produto, diga quantos usa (ex.: 1 caixa P + 2 ímãs): o custo entra no cálculo e o estoque desce a cada venda."
          acao={<button className="btn primario" onClick={() => setEditando(novo())}>Cadastrar insumo</button>}
        />
      ) : (
        grupos.map((g) => (
          <div key={g.c} className="cartao sem-pad grupo-insumo">
            <h3 className="grupo-titulo">{g.c}</h3>
            <div className="rolagem">
              <table className="tabela">
                <thead><tr><th>Item</th><th className="n">Preço</th><th className="n">Em estoque</th><th className="n">Valor</th><th /></tr></thead>
                <tbody>
                  {g.itens.map((i) => {
                    const q = estoqueInsumo(db, i)
                    const baixo = q <= i.minimo
                    return (
                      <tr key={i.id} className="clicavel" onClick={() => setEditando(i)}>
                        <td><strong>{i.nome}</strong>{baixo && <span className="etiqueta ruim" style={{ marginLeft: 8 }}>Baixo</span>}</td>
                        <td className="n">{R$(i.precoUnit)}/{i.unidade}</td>
                        <td className={'n ' + (baixo ? 'ruim' : '')}>{fmtQ(q)} {i.unidade}</td>
                        <td className="n">{R$(Math.max(0, q) * i.precoUnit)}</td>
                        <td className="n" onClick={(e) => e.stopPropagation()}><button className="btn mini" onClick={() => setComprando(i)}>+ Compra</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
      {editando && (
        <FormInsumo
          inicial={editando}
          existe={db.insumos.some((x) => x.id === editando.id)}
          onClose={() => setEditando(null)}
          onSalvar={(i) => { update((d) => salvar(d, 'insumos', i)); setEditando(null) }}
          onExcluir={() => {
            if (confirmar(`Excluir "${editando.nome}"?`)) { update((d) => remover(d, 'insumos', editando.id)); setEditando(null) }
          }}
        />
      )}
      {comprando && <FormCompraInsumo ins={comprando} onClose={() => setComprando(null)} />}
    </>
  )
}

const fmtQ = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','))

function FormInsumo({ inicial, existe, onClose, onSalvar, onExcluir }: { inicial: Insumo; existe: boolean; onClose: () => void; onSalvar: (i: Insumo) => void; onExcluir: () => void }) {
  const { db } = useDB()
  const [i, setI] = useState(inicial)
  const atual = existe ? estoqueInsumo(db, inicial) : inicial.estoqueInicial
  const [estoque, setEstoque] = useState(atual)
  // ajuda: preço do pacote ÷ quantidade
  const [pacote, setPacote] = useState(0)
  const [qtdPacote, setQtdPacote] = useState(0)
  const set = (c: Partial<Insumo>) => setI((x) => ({ ...x, ...c }))
  return (
    <Modal
      titulo={existe ? 'Editar insumo' : 'Novo insumo'}
      onClose={onClose}
      rodape={
        <>
          {existe && <button className="btn perigo" onClick={onExcluir}>Excluir</button>}
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!i.nome.trim()} onClick={() => onSalvar({ ...i, nome: i.nome.trim(), estoqueInicial: i.estoqueInicial + (estoque - atual) })}>Salvar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label="Nome" largo><input value={i.nome} onChange={(e) => set({ nome: e.target.value })} placeholder="Ex.: Caixa kraft 15×15, Ímã 10 mm, Saquinho zip" autoFocus /></Campo>
        <Campo label="Tipo"><select value={i.categoria} onChange={(e) => set({ categoria: e.target.value })}>{CATS_INSUMO.map((c) => <option key={c}>{c}</option>)}</select></Campo>
        <Campo label="Unidade"><select value={i.unidade} onChange={(e) => set({ unidade: e.target.value })}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select></Campo>
        <Campo label={`Preço por ${i.unidade} (R$)`}><Num value={i.precoUnit} onChange={(n) => set({ precoUnit: n })} /></Campo>
        <Campo label={`Estoque atual (${i.unidade})`}><Num value={estoque} min={-1e9} onChange={setEstoque} /></Campo>
        <Campo label="Avisar quando abaixo de"><Num value={i.minimo} onChange={(n) => set({ minimo: n })} /></Campo>
      </div>
      <details className="ajuda">
        <summary>Comprou em pacote? Calcule o preço por unidade</summary>
        <div className="form-grade" style={{ marginTop: 10 }}>
          <Campo label="Preço do pacote (R$)"><Num value={pacote} onChange={setPacote} /></Campo>
          <Campo label={`Quantidade no pacote (${i.unidade})`}><Num value={qtdPacote} onChange={setQtdPacote} /></Campo>
        </div>
        {pacote > 0 && qtdPacote > 0 && (
          <p className="nota">= {R$(pacote / qtdPacote)} por {i.unidade} <button className="btn mini" onClick={() => set({ precoUnit: Math.round((pacote / qtdPacote) * 10000) / 10000 })}>Usar</button></p>
        )}
      </details>
    </Modal>
  )
}

function FormCompraInsumo({ ins, onClose }: { ins: Insumo; onClose: () => void }) {
  const { update } = useDB()
  const [qtd, setQtd] = useState(0)
  const [valor, setValor] = useState(0)
  const [data, setData] = useState(hoje())
  const [atualiza, setAtualiza] = useState(true)
  const unit = qtd > 0 ? valor / qtd : 0
  return (
    <Modal
      titulo={`Compra: ${ins.nome}`}
      onClose={onClose}
      rodape={
        <>
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!qtd || !valor}
            onClick={() => {
              update((d) => {
                let r = salvar(d, 'despesas', { id: uid(), data, categoria: CAT_INSUMO, descricao: `${fmtQ(qtd)} ${ins.unidade} ${ins.nome}`, valor, insumoId: ins.id, qtd })
                if (atualiza) r = salvar(r, 'insumos', { ...ins, precoUnit: Math.round(unit * 10000) / 10000 })
                return r
              })
              onClose()
            }}>Registrar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label={`Quantidade (${ins.unidade})`}><Num value={qtd} onChange={setQtd} autoFocus /></Campo>
        <Campo label="Valor total pago (R$)" dica="Inclua o frete"><Num value={valor} onChange={setValor} /></Campo>
        <Campo label="Data"><input type="date" value={data} onChange={(e) => setData(e.target.value)} /></Campo>
      </div>
      {qtd > 0 && valor > 0 && <p className="nota">{R$(unit)} por {ins.unidade}. Entra no estoque e aparece em Despesas como compra de estoque (não reduz o lucro do mês: o custo entra peça a peça nas vendas).</p>}
      <label className="check"><input type="checkbox" checked={atualiza} onChange={(e) => setAtualiza(e.target.checked)} /> Atualizar o preço por {ins.unidade} para {R$(unit)}</label>
    </Modal>
  )
}

/* ---------- consumo ---------- */
function Consumo() {
  const { db } = useDB()
  const [periodo, setPeriodo] = useState<'mes' | 'tudo'>('mes')
  const [mes, setMes] = useState(hoje().slice(0, 7))
  const [ini, fim] = periodo === 'tudo' ? ['0000-01-01', '9999-12-31'] : intervaloMes(mes)
  const c = useMemo(() => consumoPeriodo(db, ini, fim), [db, ini, fim])

  const fil = db.filamentos.map((f) => ({ f, x: c.fil.get(f.id) })).filter((r) => r.x)
  const ins = db.insumos.map((i) => ({ i, x: c.ins.get(i.id) })).filter((r) => r.x)
  const tot = {
    gF: fil.reduce((s, r) => s + r.x!.gramas, 0), rF: fil.reduce((s, r) => s + r.x!.valor, 0),
    cF: fil.reduce((s, r) => s + r.x!.compradoR, 0), rI: ins.reduce((s, r) => s + r.x!.valor, 0), cI: ins.reduce((s, r) => s + r.x!.compradoR, 0),
  }
  const titulo = periodo === 'tudo' ? 'desde o começo' : mesLongo(mes)

  return (
    <>
      <div className="filtros">
        <select value={periodo} onChange={(e) => setPeriodo(e.target.value as typeof periodo)} aria-label="Período">
          <option value="mes">Por mês</option>
          <option value="tudo">Desde o começo</option>
        </select>
        {periodo === 'mes' && <input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} aria-label="Mês" />}
      </div>
      <section className="kpis">
        <div className="kpi"><span className="kpi-rotulo">Filamento usado</span><strong className="kpi-valor">{gramas(tot.gF)}</strong><span className="kpi-det">{titulo}</span></div>
        <div className="kpi"><span className="kpi-rotulo">Valor do filamento usado</span><strong className="kpi-valor">{R$(tot.rF)}</strong><span className="kpi-det">pelo preço/kg atual</span></div>
        <div className="kpi"><span className="kpi-rotulo">Gasto comprando filamento</span><strong className="kpi-valor">{R$(tot.cF)}</strong><span className="kpi-det">{titulo}</span></div>
        <div className="kpi"><span className="kpi-rotulo">Embalagens e insumos</span><strong className="kpi-valor">{R$(tot.rI)}</strong><span className="kpi-det">usados · {R$(tot.cI)} comprados</span></div>
      </section>

      <div className="cartao sem-pad grupo-insumo">
        <h3 className="grupo-titulo">Filamentos</h3>
        <div className="rolagem">
          <table className="tabela">
            <thead><tr><th>Filamento</th><th className="n">Usado</th><th className="n">Valor usado</th><th className="n">Comprado</th><th className="n">Gasto na compra</th><th className="n">Estoque hoje</th></tr></thead>
            <tbody>
              {fil.length === 0 && <tr><td colSpan={6} className="mudo">Nada usado ou comprado no período.</td></tr>}
              {fil.sort((a, b) => b.x!.gramas - a.x!.gramas).map(({ f, x }) => (
                <tr key={f.id}>
                  <td><strong>{f.material} {f.cor}</strong><small className="bloco mudo">{f.marca}</small></td>
                  <td className="n">{gramas(x!.gramas)}</td>
                  <td className="n">{R$(x!.valor)}</td>
                  <td className="n">{x!.compradoG ? gramas(x!.compradoG) : '—'}</td>
                  <td className="n">{x!.compradoR ? R$(x!.compradoR) : '—'}</td>
                  <td className="n">{gramas(estoqueFilamento(db, f))}</td>
                </tr>
              ))}
            </tbody>
            {fil.length > 0 && <tfoot><tr><td>Total</td><td className="n">{gramas(tot.gF)}</td><td className="n">{R$(tot.rF)}</td><td /><td className="n">{R$(tot.cF)}</td><td /></tr></tfoot>}
          </table>
        </div>
      </div>

      <div className="cartao sem-pad grupo-insumo">
        <h3 className="grupo-titulo">Embalagens e insumos</h3>
        <div className="rolagem">
          <table className="tabela">
            <thead><tr><th>Item</th><th className="n">Usado</th><th className="n">Valor usado</th><th className="n">Comprado</th><th className="n">Gasto na compra</th><th className="n">Estoque hoje</th></tr></thead>
            <tbody>
              {ins.length === 0 && <tr><td colSpan={6} className="mudo">Nada usado ou comprado no período.</td></tr>}
              {ins.sort((a, b) => b.x!.valor - a.x!.valor).map(({ i, x }) => (
                <tr key={i.id}>
                  <td><strong>{i.nome}</strong><small className="bloco mudo">{i.categoria}</small></td>
                  <td className="n">{fmtQ(x!.qtd)} {i.unidade}</td>
                  <td className="n">{R$(x!.valor)}</td>
                  <td className="n">{x!.compradoQ ? `${fmtQ(x!.compradoQ)} ${i.unidade}` : '—'}</td>
                  <td className="n">{x!.compradoR ? R$(x!.compradoR) : '—'}</td>
                  <td className="n">{fmtQ(estoqueInsumo(db, i))} {i.unidade}</td>
                </tr>
              ))}
            </tbody>
            {ins.length > 0 && <tfoot><tr><td>Total</td><td /><td className="n">{R$(tot.rI)}</td><td /><td className="n">{R$(tot.cI)}</td><td /></tr></tfoot>}
          </table>
        </div>
      </div>
      <p className="nota">"Usado" vem das vendas (orçamentos e cancelados não contam). "Comprado" vem das compras registradas no estoque.</p>
    </>
  )
}
