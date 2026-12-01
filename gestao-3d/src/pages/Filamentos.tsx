import { useState } from 'react'
import { useDB, uid, hoje, salvar, remover } from '../store'
import { CAT_FILAMENTO, estoqueFilamento } from '../calc'
import type { Filamento } from '../types'
import { Campo, Modal, Num, R$, gramas, Vazio, confirmar } from '../ui'

export const MATERIAIS = ['PLA', 'PLA Silk', 'PETG', 'ABS', 'ASA', 'TPU', 'Resina', 'Nylon', 'PLA-CF']

export function ListaFilamentos() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Filamento | null>(null)
  const [comprando, setComprando] = useState<Filamento | null>(null)

  const novo = (): Filamento => ({ id: uid(), material: 'PLA', cor: '', marca: '', precoKg: 0, estoqueInicialG: 1000, minimoG: 300 })
  const valorEstoque = db.filamentos.reduce((s, f) => s + (Math.max(0, estoqueFilamento(db, f)) / 1000) * f.precoKg, 0)

  return (
    <>
      <div className="sub-cab">
        <p className="mudo">{db.filamentos.length ? `${db.filamentos.length} filamentos · estoque avaliado em ${R$(valorEstoque)}` : 'Cadastre cada filamento com material, cor e marca'}</p>
        <button className="btn primario" onClick={() => setEditando(novo())}>+ Novo filamento</button>
      </div>

      {db.filamentos.length === 0 ? (
        <Vazio
          titulo="Nenhum filamento cadastrado"
          texto="Cadastre cada rolo/cor com o preço por kg. O estoque desce sozinho a cada venda e sobe quando você registra uma compra."
          acao={<button className="btn primario" onClick={() => setEditando(novo())}>Cadastrar filamento</button>}
        />
      ) : (
        <div className="cards-fil">
          {db.filamentos.map((f) => {
            const g = estoqueFilamento(db, f)
            const ref = Math.max(1000, f.minimoG * 3, g)
            const baixo = g <= f.minimoG
            return (
              <div key={f.id} className={'cartao fil' + (baixo ? ' baixo' : '')}>
                <div className="fil-topo">
                  <div>
                    <strong>{f.material} {f.cor}</strong>
                    <small className="bloco mudo">{f.marca || 'Sem marca'} · {R$(f.precoKg)}/kg</small>
                  </div>
                  {baixo && <span className="etiqueta ruim">Estoque baixo</span>}
                </div>
                <div className="fil-num">{gramas(g)}</div>
                <div className="barra" role="meter" aria-valuemin={0} aria-valuemax={ref} aria-valuenow={Math.max(0, g)} aria-label="Estoque">
                  <span style={{ width: `${Math.max(0, Math.min(100, (g / ref) * 100))}%` }} />
                  <i style={{ left: `${(f.minimoG / ref) * 100}%` }} title="Mínimo" />
                </div>
                <small className="mudo">mínimo {gramas(f.minimoG)} · valor {R$((Math.max(0, g) / 1000) * f.precoKg)}</small>
                <div className="fil-acoes">
                  <button className="btn" onClick={() => setComprando(f)}>+ Registrar compra</button>
                  <button className="btn" onClick={() => setEditando(f)}>Editar</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editando && <FormFilamento inicial={editando} onClose={() => setEditando(null)} existe={db.filamentos.some((x) => x.id === editando.id)}
        onSalvar={(f) => { update((d) => salvar(d, 'filamentos', f)); setEditando(null) }}
        onExcluir={() => {
          if (confirmar(`Excluir ${editando.material} ${editando.cor}?`)) {
            update((d) => remover(d, 'filamentos', editando.id))
            setEditando(null)
          }
        }} />}
      {comprando && <FormCompra fil={comprando} onClose={() => setComprando(null)} />}
    </>
  )
}

function FormFilamento({ inicial, existe, onClose, onSalvar, onExcluir }: { inicial: Filamento; existe: boolean; onClose: () => void; onSalvar: (f: Filamento) => void; onExcluir: () => void }) {
  const { db } = useDB()
  const [f, setF] = useState(inicial)
  const atual = existe ? estoqueFilamento(db, inicial) : inicial.estoqueInicialG
  const [estoque, setEstoque] = useState(Math.round(atual))
  const set = (c: Partial<Filamento>) => setF((x) => ({ ...x, ...c }))
  return (
    <Modal
      titulo={existe ? 'Editar filamento' : 'Novo filamento'}
      onClose={onClose}
      rodape={
        <>
          {existe && <button className="btn perigo" onClick={onExcluir}>Excluir</button>}
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!f.cor.trim() && !f.material.trim()}
            onClick={() => onSalvar({ ...f, estoqueInicialG: f.estoqueInicialG + (estoque - atual) })}>Salvar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label="Material">
          <input value={f.material} onChange={(e) => set({ material: e.target.value })} list="mats" />
          <datalist id="mats">{MATERIAIS.map((m) => <option key={m} value={m} />)}</datalist>
        </Campo>
        <Campo label="Cor"><input value={f.cor} onChange={(e) => set({ cor: e.target.value })} placeholder="Preto, Branco…" autoFocus /></Campo>
        <Campo label="Marca"><input value={f.marca} onChange={(e) => set({ marca: e.target.value })} /></Campo>
        <Campo label="Preço por kg (R$)" dica="Rolo de 1 kg = preço do rolo"><Num value={f.precoKg} onChange={(n) => set({ precoKg: n })} /></Campo>
        <Campo label="Estoque atual (g)" dica={existe ? 'Pese o rolo para corrigir o estoque' : 'Quanto você tem agora'}><Num value={estoque} min={-1e9} onChange={setEstoque} /></Campo>
        <Campo label="Avisar quando abaixo de (g)"><Num value={f.minimoG} onChange={(n) => set({ minimoG: n })} /></Campo>
      </div>
    </Modal>
  )
}

function FormCompra({ fil, onClose }: { fil: Filamento; onClose: () => void }) {
  const { update } = useDB()
  const [rolos, setRolos] = useState(1)
  const [gRolo, setGRolo] = useState(1000)
  const [valor, setValor] = useState(fil.precoKg)
  const [data, setData] = useState(hoje())
  const [atualizaPreco, setAtualizaPreco] = useState(true)
  const g = rolos * gRolo
  const porKg = g ? valor / (g / 1000) : 0
  return (
    <Modal
      titulo={`Compra: ${fil.material} ${fil.cor}`}
      onClose={onClose}
      rodape={
        <>
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!g || !valor}
            onClick={() => {
              update((d) => {
                let r = salvar(d, 'despesas', {
                  id: uid(), data, categoria: CAT_FILAMENTO, descricao: `${rolos}× ${fil.material} ${fil.cor} ${fil.marca}`.trim(),
                  valor, filamentoId: fil.id, gramas: g,
                })
                if (atualizaPreco) r = salvar(r, 'filamentos', { ...fil, precoKg: Math.round(porKg * 100) / 100 })
                return r
              })
              onClose()
            }}>Registrar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label="Rolos"><Num value={rolos} step="1" onChange={setRolos} /></Campo>
        <Campo label="Gramas por rolo"><Num value={gRolo} onChange={setGRolo} /></Campo>
        <Campo label="Valor total pago (R$)" dica="Inclua o frete da compra"><Num value={valor} onChange={setValor} /></Campo>
        <Campo label="Data"><input type="date" value={data} onChange={(e) => setData(e.target.value)} /></Campo>
      </div>
      <p className="nota">Entra {gramas(g)} no estoque · {R$(porKg)}/kg. A compra aparece em Despesas como estoque (não reduz o lucro do mês, porque o filamento já entra no custo de cada peça vendida).</p>
      <label className="check"><input type="checkbox" checked={atualizaPreco} onChange={(e) => setAtualizaPreco(e.target.checked)} /> Atualizar preço/kg do filamento para {R$(porKg)}</label>
    </Modal>
  )
}
