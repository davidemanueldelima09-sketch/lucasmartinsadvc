import { useMemo, useState } from 'react'
import { useDB, hoje } from '../store'
import { totaisVenda, vendaAtiva } from '../calc'
import { Cabecalho, R$, dataBR, Vazio } from '../ui'
import Ajuda from '../Ajuda'

type Cliente = { nome: string; contato: string; pedidos: number; total: number; lucro: number; ultima: string; primeira: string; aReceber: number }

const diasDesde = (iso: string) => Math.floor((Date.parse(hoje()) - Date.parse(iso)) / 86400000)

export default function Clientes() {
  const { db } = useDB()
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState<'total' | 'pedidos' | 'ultima' | 'nome'>('total')

  const clientes = useMemo(() => {
    const mapa = new Map<string, Cliente>()
    for (const v of db.vendas) {
      if (!vendaAtiva(v) || !v.cliente.trim()) continue
      const k = v.cliente.trim().toLowerCase()
      const t = totaisVenda(v)
      const c = mapa.get(k) ?? { nome: v.cliente.trim(), contato: '', pedidos: 0, total: 0, lucro: 0, ultima: '', primeira: v.data, aReceber: 0 }
      c.pedidos++
      c.total += t.receita
      c.lucro += t.lucro
      if (!v.pago) c.aReceber += t.receita
      if (v.data >= c.ultima) {
        c.ultima = v.data
        if (v.contato) c.contato = v.contato
      }
      if (!c.contato && v.contato) c.contato = v.contato
      if (v.data < c.primeira) c.primeira = v.data
      mapa.set(k, c)
    }
    return [...mapa.values()]
  }, [db.vendas])

  const b = busca.trim().toLowerCase()
  const lista = clientes
    .filter((c) => !b || `${c.nome} ${c.contato}`.toLowerCase().includes(b))
    .sort((x, y) =>
      ordem === 'nome' ? x.nome.localeCompare(y.nome) : ordem === 'ultima' ? y.ultima.localeCompare(x.ultima) : y[ordem] - x[ordem],
    )
  const recorrentes = clientes.filter((c) => c.pedidos > 1).length
  const sumidos = clientes.filter((c) => c.pedidos > 1 && diasDesde(c.ultima) > 60)

  return (
    <>
      <Cabecalho
        titulo="Clientes"
        sub={clientes.length ? `${clientes.length} clientes · ${recorrentes} voltaram a comprar (${Math.round((recorrentes / clientes.length) * 100)}%)` : 'Montado automaticamente a partir das vendas'}
      />
      <Ajuda pagina="clientes" />
      {clientes.length === 0 ? (
        <Vazio titulo="Nenhum cliente ainda" texto="Ao registrar vendas com o nome do cliente, ele aparece aqui com o histórico de compras, total gasto e contato." />
      ) : (
        <>
          {sumidos.length > 0 && (
            <div className="aviso-inicio">
              <strong>Clientes recorrentes sem comprar há mais de 60 dias</strong>
              <p className="nota">Vale mandar uma mensagem com novidades: {sumidos.slice(0, 6).map((c) => c.nome).join(', ')}{sumidos.length > 6 ? '…' : ''}</p>
            </div>
          )}
          <div className="filtros">
            <input type="search" placeholder="Buscar cliente ou contato" value={busca} onChange={(e) => setBusca(e.target.value)} />
            <select value={ordem} onChange={(e) => setOrdem(e.target.value as typeof ordem)} aria-label="Ordenar">
              <option value="total">Quem mais gastou</option>
              <option value="pedidos">Mais pedidos</option>
              <option value="ultima">Compra mais recente</option>
              <option value="nome">Nome (A–Z)</option>
            </select>
          </div>
          <div className="cartao sem-pad">
            <div className="rolagem">
              <table className="tabela">
                <thead>
                  <tr><th>Cliente</th><th>Contato</th><th className="n">Pedidos</th><th className="n">Total gasto</th><th className="n">Lucro gerado</th><th className="n">A receber</th><th>Última compra</th></tr>
                </thead>
                <tbody>
                  {lista.map((c) => (
                    <tr key={c.nome} className="clicavel" onClick={() => (location.hash = 'vendas?q=' + encodeURIComponent(c.nome))}>
                      <td><strong>{c.nome}</strong>{c.pedidos > 1 && <small className="bloco mudo">cliente desde {dataBR(c.primeira)}</small>}</td>
                      <td onClick={(e) => e.stopPropagation()}>{linkContato(c.contato)}</td>
                      <td className="n">{c.pedidos}</td>
                      <td className="n">{R$(c.total)}</td>
                      <td className="n">{R$(c.lucro)}</td>
                      <td className={'n ' + (c.aReceber > 0 ? 'ruim' : 'mudo')}>{c.aReceber > 0 ? R$(c.aReceber) : '—'}</td>
                      <td>{dataBR(c.ultima)} <small className="mudo">({diasDesde(c.ultima)} dias)</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="nota">Clique num cliente para ver os pedidos dele. Orçamentos e cancelados não contam.</p>
        </>
      )}
    </>
  )
}

function linkContato(c: string) {
  if (!c) return <span className="mudo">—</span>
  const digitos = c.replace(/\D/g, '')
  if (digitos.length >= 10 && digitos.length <= 13) {
    const tel = digitos.length <= 11 ? '55' + digitos : digitos
    return <a href={`https://wa.me/${tel}`} target="_blank" rel="noreferrer">{c}</a>
  }
  if (/^@[\w.]+$/.test(c.trim())) return <a href={`https://instagram.com/${c.trim().slice(1)}`} target="_blank" rel="noreferrer">{c}</a>
  return c
}
