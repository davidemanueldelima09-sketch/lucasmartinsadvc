import { useMemo, useState } from 'react'
import { useDB, uid, hoje, salvar, remover } from '../store'
import { custoProducao, totaisVenda, proximoNumero, STATUS } from '../calc'
import CamposPeca from '../CamposPeca'
import { abrirWhats, imprimirOrcamento, msgCobranca, msgOrcamento, msgPronto, numeroWhats } from '../whatsapp'
import type { DB, ItemVenda, StatusVenda, Venda } from '../types'
import { Cabecalho, Campo, Modal, Num, R$, pct, dataBR, Vazio, confirmar } from '../ui'
import Ajuda from '../Ajuda'

function novaVenda(db: DB): Venda {
  const c = db.canais[0]
  return {
    id: uid(), numero: proximoNumero(db), data: hoje(), prazo: '', cliente: '', contato: '',
    canalId: c?.id ?? '', taxaPct: c?.taxaPct ?? 0, taxaFixa: c?.taxaFixa ?? 0, impostoPct: db.config.impostoPct || 0,
    itens: [], freteCobrado: 0, custoEnvio: 0, desconto: 0, status: 'producao', pago: false, obs: '',
  }
}

function itemDoProduto(db: DB, produtoId: string): ItemVenda {
  const p = db.produtos.find((x) => x.id === produtoId)
  const base: ItemVenda = {
    id: uid(), produtoId: p?.id ?? '', descricao: p?.nome ?? '', qtd: 1, precoUnit: p?.preco ?? 0,
    materiais: p ? p.materiais.map((m) => ({ ...m })) : db.filamentos[0] ? [{ filamentoId: db.filamentos[0].id, gramas: 0 }] : [],
    impressoraId: p?.impressoraId ?? '', horas: p?.horas ?? 0,
    minutosTrabalho: p?.minutosTrabalho ?? 0, insumos: p ? p.insumos.map((u) => ({ ...u })) : [], extras: p?.extras ?? 0, custoUnit: 0,
  }
  return recalcular(db, base)
}

function recalcular(db: DB, i: ItemVenda): ItemVenda {
  return { ...i, custoUnit: custoProducao(db, i).total }
}

export const atrasada = (v: Venda) => !!v.prazo && v.prazo < hoje() && (v.status === 'producao' || v.status === 'pronto')

export default function Vendas() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Venda | null>(null)
  const [filtroStatus, setFiltroStatus] = useState<'todas' | 'abertas' | StatusVenda | 'naopagas'>('todas')
  const [mes, setMes] = useState('')
  const [busca, setBusca] = useState(() => decodeURIComponent(location.hash.split('?q=')[1] ?? ''))

  const lista = useMemo(() => {
    const b = busca.trim().toLowerCase()
    return db.vendas
      .filter((v) => {
        if (filtroStatus === 'abertas' && !['producao', 'pronto'].includes(v.status)) return false
        if (filtroStatus === 'naopagas' && (v.pago || v.status === 'cancelado' || v.status === 'orcamento')) return false
        if (!['todas', 'abertas', 'naopagas', 'site'].includes(filtroStatus) && v.status !== filtroStatus) return false
        if (mes && !v.data.startsWith(mes)) return false
        if (filtroStatus === ('site' as never) && v.origem !== 'site') return false
        if (b && !`${v.numero} ${v.cliente} ${v.contato} ${v.itens.map((i) => i.descricao).join(' ')}`.toLowerCase().includes(b)) return false
        return true
      })
      .sort((a, b) => b.data.localeCompare(a.data) || b.numero - a.numero)
  }, [db.vendas, filtroStatus, mes, busca])

  const salvarVenda = (v: Venda) => {
    update((d) => {
      const nova = !d.vendas.some((x) => x.id === v.id)
      // outro aparelho pode ter usado o mesmo número enquanto o formulário estava aberto
      const numero = nova && d.vendas.some((x) => x.numero === v.numero) ? proximoNumero(d) : v.numero
      return salvar(d, 'vendas', { ...v, numero })
    })
    setEditando(null)
  }

  const alterar = (v: Venda, campos: Partial<Venda>) => update((d) => salvar(d, 'vendas', { ...v, ...campos }))

  const tot = lista.reduce(
    (s, v) => {
      if (v.status === 'cancelado' || v.status === 'orcamento') return s
      const t = totaisVenda(v)
      return { receita: s.receita + t.receita, lucro: s.lucro + t.lucro }
    },
    { receita: 0, lucro: 0 },
  )

  return (
    <>
      <Cabecalho titulo="Vendas" sub="Pedidos, orçamentos e entregas">
        <button className="btn primario" onClick={() => setEditando(novaVenda(db))}>+ Nova venda</button>
      </Cabecalho>
      <Ajuda pagina="vendas" />

      <div className="filtros">
        <input type="search" placeholder="Buscar cliente, nº ou produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value as typeof filtroStatus)} aria-label="Status">
          <option value="todas">Todos os status</option>
          <option value="abertas">Em aberto (produção/pronto)</option>
          <option value="naopagas">Não pagas</option>
          <option value="site">🛒 Vindos do site</option>
          {Object.entries(STATUS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
        <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês" />
        {mes && <button className="btn" onClick={() => setMes('')}>Todos os meses</button>}
      </div>

      {db.vendas.length === 0 ? (
        <Vazio
          titulo="Nenhuma venda ainda"
          texto="Registre pedidos e orçamentos. O custo de cada peça é calculado automaticamente a partir do filamento, tempo de impressão e acabamento."
          acao={<button className="btn primario" onClick={() => setEditando(novaVenda(db))}>Registrar primeira venda</button>}
        />
      ) : (
        <div className="cartao sem-pad">
          <div className="rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Nº</th><th>Data</th><th>Entrega</th><th>Cliente</th><th>Itens</th><th>Canal</th>
                  <th className="n">Valor</th><th className="n">Lucro</th><th>Status</th><th>Pago</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((v) => {
                  const t = totaisVenda(v)
                  const inativa = v.status === 'cancelado' || v.status === 'orcamento'
                  return (
                    <tr key={v.id} className={'clicavel' + (inativa ? ' inativa' : '')} onClick={() => setEditando(v)}>
                      <td>#{v.numero}</td>
                      <td>{dataBR(v.data)}</td>
                      <td className={atrasada(v) ? 'ruim' : ''}>{v.prazo ? dataBR(v.prazo).slice(0, 5) : <span className="mudo">—</span>}{atrasada(v) && <small className="bloco">atrasado</small>}</td>
                      <td>{v.cliente || <span className="mudo">—</span>}{v.origem === 'site' && <span className="selo-site" title="Pedido feito pelo site">🛒 Site</span>}</td>
                      <td className="itens-resumo">{v.itens.map((i) => `${i.qtd}× ${i.descricao}`).join(', ') || <span className="mudo">—</span>}</td>
                      <td>{db.canais.find((c) => c.id === v.canalId)?.nome ?? '—'}</td>
                      <td className="n">{R$(t.receita)}</td>
                      <td className={'n ' + (t.lucro < 0 ? 'ruim' : '')}>{R$(t.lucro)}<small> {pct(t.margem)}</small></td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select className={'status s-' + v.status} value={v.status} onChange={(e) => alterar(v, { status: e.target.value as StatusVenda })} aria-label="Status">
                          {Object.entries(STATUS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
                        </select>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button className={'pill ' + (v.pago ? 'bom' : 'aviso')} onClick={() => alterar(v, { pago: !v.pago })} disabled={inativa}>
                          {v.pago ? 'Pago' : 'Pendente'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={6}>{lista.length} registro{lista.length === 1 ? '' : 's'} (orçamentos e cancelados fora da soma)</td>
                  <td className="n">{R$(tot.receita)}</td>
                  <td className="n">{R$(tot.lucro)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {editando && (
        <FormVenda
          inicial={editando}
          onClose={() => setEditando(null)}
          onSalvar={salvarVenda}
          onExcluir={
            db.vendas.some((x) => x.id === editando.id)
              ? () => {
                  if (confirmar(`Excluir a venda #${editando.numero}?`)) {
                    update((d) => remover(d, 'vendas', editando.id))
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

function FormVenda({ inicial, onClose, onSalvar, onExcluir }: { inicial: Venda; onClose: () => void; onSalvar: (v: Venda) => void; onExcluir?: () => void }) {
  const { db } = useDB()
  const [v, setV] = useState<Venda>(inicial)
  const [aberto, setAberto] = useState<string | null>(null)
  const set = (c: Partial<Venda>) => setV((x) => ({ ...x, ...c }))
  const setItem = (id: string, c: Partial<ItemVenda>) =>
    setV((x) => ({ ...x, itens: x.itens.map((i) => (i.id === id ? recalcular(db, { ...i, ...c }) : i)) }))
  const t = totaisVenda(v)
  // clientes já atendidos: nome → contato (para preencher automaticamente)
  const clientes = new Map<string, string>()
  const nomesClientes = new Set<string>()
  for (const x of [...db.vendas].sort((a, b) => a.data.localeCompare(b.data))) {
    if (!x.cliente.trim()) continue
    nomesClientes.add(x.cliente.trim())
    if (x.contato) clientes.set(x.cliente.trim().toLowerCase(), x.contato)
  }

  const addItem = (produtoId: string) => {
    const it = itemDoProduto(db, produtoId)
    setV((x) => ({ ...x, itens: [...x.itens, it] }))
    if (!produtoId) setAberto(it.id)
  }

  const valido = v.itens.length > 0 && v.itens.every((i) => i.descricao.trim() && i.qtd > 0)

  return (
    <Modal
      titulo={onExcluir ? `Venda #${v.numero}` : 'Nova venda'}
      onClose={onClose}
      rodape={
        <>
          {onExcluir && <button className="btn perigo" onClick={onExcluir}>Excluir</button>}
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!valido} onClick={() => onSalvar(v)}>Salvar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label="Cliente">
          <input
            value={v.cliente}
            list="clientes-conhecidos"
            placeholder="Nome"
            onChange={(e) => {
              const nome = e.target.value
              const anterior = !v.contato && clientes.get(nome.trim().toLowerCase())
              set(anterior ? { cliente: nome, contato: anterior } : { cliente: nome })
            }}
          />
          <datalist id="clientes-conhecidos">{[...nomesClientes].map((n) => <option key={n} value={n} />)}</datalist>
        </Campo>
        <Campo label="Contato"><input value={v.contato} onChange={(e) => set({ contato: e.target.value })} placeholder="WhatsApp, @instagram…" /></Campo>
        <Campo label="Data do pedido"><input type="date" value={v.data} onChange={(e) => set({ data: e.target.value })} /></Campo>
        <Campo label="Prazo de entrega"><input type="date" value={v.prazo} onChange={(e) => set({ prazo: e.target.value })} /></Campo>
        <Campo label="Canal de venda">
          <select
            value={v.canalId}
            onChange={(e) => {
              const c = db.canais.find((x) => x.id === e.target.value)
              set({ canalId: e.target.value, taxaPct: c?.taxaPct ?? 0, taxaFixa: c?.taxaFixa ?? 0 })
            }}
          >
            {db.canais.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            <option value="">Outro</option>
          </select>
        </Campo>
        <Campo label="Status">
          <select value={v.status} onChange={(e) => set({ status: e.target.value as StatusVenda })}>
            {Object.entries(STATUS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </Campo>
        <Campo label="Pagamento">
          <label className="check"><input type="checkbox" checked={v.pago} onChange={(e) => set({ pago: e.target.checked })} /> Já recebido</label>
        </Campo>
      </div>

      <h4 className="secao">Itens</h4>
      {v.itens.length === 0 && <p className="mudo">Adicione um produto do catálogo ou uma peça personalizada.</p>}
      <div className="itens">
        {v.itens.map((i) => (
          <div className="item" key={i.id}>
            <div className="item-linha">
              <input className="item-desc" value={i.descricao} onChange={(e) => setItem(i.id, { descricao: e.target.value })} placeholder="Descrição da peça" aria-label="Descrição" />
              <label className="mini"><span>Qtd</span><Num value={i.qtd} min={1} step="1" onChange={(n) => setItem(i.id, { qtd: n })} /></label>
              <label className="mini"><span>Preço un.</span><Num value={i.precoUnit} onChange={(n) => setItem(i.id, { precoUnit: n })} /></label>
              <div className="item-total">
                <strong>{R$(i.qtd * i.precoUnit)}</strong>
                <small>custo {R$(i.qtd * i.custoUnit)}</small>
              </div>
              <button className="btn-icone" title="Detalhes de custo" aria-expanded={aberto === i.id} onClick={() => setAberto(aberto === i.id ? null : i.id)}>⚙</button>
              <button className="btn-icone" title="Remover item" onClick={() => setV((x) => ({ ...x, itens: x.itens.filter((y) => y.id !== i.id) }))}>✕</button>
            </div>
            {aberto === i.id && (
              <div className="item-custo">
                <CamposPeca compacto valor={i} onChange={(c) => setItem(i.id, c)} />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="add-item">
        <select value="" onChange={(e) => e.target.value !== '-' && addItem(e.target.value)} aria-label="Adicionar produto">
          <option value="-">+ Adicionar produto do catálogo…</option>
          {db.produtos.map((p) => <option key={p.id} value={p.id}>{p.nome} — {R$(p.preco)}</option>)}
        </select>
        <button className="btn" onClick={() => addItem('')}>+ Peça personalizada</button>
      </div>

      <h4 className="secao">Frete, desconto, taxas e imposto</h4>
      <div className="form-grade">
        <Campo label="Frete cobrado do cliente"><Num value={v.freteCobrado} onChange={(n) => set({ freteCobrado: n })} /></Campo>
        <Campo label="Custo real do envio"><Num value={v.custoEnvio} onChange={(n) => set({ custoEnvio: n })} /></Campo>
        <Campo label="Desconto (R$)"><Num value={v.desconto} onChange={(n) => set({ desconto: n })} /></Campo>
        <Campo label="Taxa do canal (%)"><Num value={v.taxaPct} onChange={(n) => set({ taxaPct: n })} /></Campo>
        <Campo label="Taxa fixa (R$)"><Num value={v.taxaFixa} onChange={(n) => set({ taxaFixa: n })} /></Campo>
        <Campo label="Imposto (%)"><Num value={v.impostoPct} onChange={(n) => set({ impostoPct: n })} /></Campo>
        <Campo label="Observações" largo><textarea rows={2} value={v.obs} onChange={(e) => set({ obs: e.target.value })} placeholder="Cor, prazo, detalhes do pedido…" /></Campo>
      </div>

      <dl className="resumo-venda">
        <div><dt>Total cobrado</dt><dd>{R$(t.receita)}</dd></div>
        <div><dt>Custo das peças</dt><dd>{R$(t.custo)}</dd></div>
        <div><dt>Taxas, imposto e envio</dt><dd>{R$(t.taxas + t.impostos + (v.custoEnvio || 0))}</dd></div>
        <div className={t.lucro < 0 ? 'ruim' : 'bom'}><dt>Lucro</dt><dd>{R$(t.lucro)} <small>({pct(t.margem)})</small></dd></div>
      </dl>
      {v.itens.length > 0 && (
        <div className="enviar-cliente">
          <span className="mudo">Enviar para o cliente{numeroWhats(v.contato) ? '' : ' (sem telefone no contato: o WhatsApp vai pedir para escolher a conversa)'}:</span>
          <div className="linha-botoes">
            <button className="btn whats" onClick={() => abrirWhats(v.contato, msgOrcamento(db, v))}>💬 Orçamento</button>
            <button className="btn whats" onClick={() => abrirWhats(v.contato, msgPronto(db, v))}>💬 Avisar que está pronto</button>
            {!v.pago && <button className="btn whats" onClick={() => abrirWhats(v.contato, msgCobranca(db, v))}>💬 Lembrar pagamento</button>}
            <button className="btn" onClick={() => imprimirOrcamento(db, v)}>🖨️ Imprimir / PDF</button>
          </div>
        </div>
      )}
    </Modal>
  )
}
