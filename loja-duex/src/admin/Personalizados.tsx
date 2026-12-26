import { useState } from 'react'
import { chamarPerso, type Personalizado } from './api'
import { brl, linkFotoCliente, mascaraCep, mascaraCpf, numeroWhats } from '../api'

const STATUS: Record<string, string> = { novo: 'Novo', producao: 'Em produção', pronto: 'Pronto', entregue: 'Entregue', cancelado: 'Cancelado' }
const ABERTOS = ['novo', 'producao', 'pronto']

export default function Personalizados({ pedidos, erro, recarregar }: { pedidos: Personalizado[] | null; erro: string; recarregar: () => Promise<void> }) {
  const [filtro, setFiltro] = useState('abertos')
  const [busca, setBusca] = useState('')
  const b = busca.trim().toLowerCase()
  const lista = (pedidos ?? []).filter((p) => (filtro === 'todos' || (filtro === 'abertos' ? ABERTOS.includes(p.status) : p.status === filtro)) && (!b || `p${p.numero} ${p.nome} ${p.whatsapp} ${p.produto}`.toLowerCase().includes(b)))
  return (
    <section>
      <div className="adm-cab"><h2>Pedidos personalizados</h2><p>Pedidos com foto feitos no site. CPF e endereço só aparecem aqui.</p></div>
      <div className="adm-filtros">
        {[['abertos', `Em aberto (${(pedidos ?? []).filter((p) => ABERTOS.includes(p.status)).length})`], ...Object.entries(STATUS), ['todos', 'Todos']].map(([id, n]) => <button key={id} className={filtro === id ? 'ativo' : ''} onClick={() => setFiltro(id)}>{n}</button>)}
      </div>
      <input className="adm-busca" type="search" placeholder="Buscar por número, cliente ou produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {erro && <p className="adm-erro">{erro}</p>}
      {pedidos ? lista.length === 0 && <p className="adm-vazio">Nenhum pedido aqui.</p> : !erro && <div className="adm-carregando"><span /></div>}
      <div className="adm-pedidos">{lista.map((p) => <Cartao key={p.id} p={p} recarregar={recarregar} />)}</div>
    </section>
  )
}

function Cartao({ p, recarregar }: { p: Personalizado; recarregar: () => Promise<void> }) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [valor, setValor] = useState(p.valor == null ? '' : String(p.valor).replace('.', ','))
  const v = valor.trim() ? Number(valor.replace(/\./g, valor.includes(',') ? '' : '.').replace(',', '.')) : null
  const mudou = v !== (p.valor == null ? null : Number(p.valor))
  const fazer = async (acao: string, c = {}) => {
    setOcupado(true); setErro('')
    try { await chamarPerso(acao, { id: p.id, ...c }); await recarregar() } catch (e) { setErro((e as Error).message) }
    setOcupado(false)
  }
  const tel = numeroWhats(p.whatsapp)
  const msg = `Olá, ${p.nome.split(' ')[0]}! Aqui é da Duex 3D, sobre o seu pedido personalizado P${p.numero} (${p.produto}).${p.valor ? ` O valor fica em ${brl(Number(p.valor))}.` : ''}`
  const fotos = (t: string, ids: string[]) => ids.length > 0 && (
    <div><span className="adm-mudo">{t}</span><div className="adm-perso-fotos">{ids.map((id, i) => <a key={id} href={linkFotoCliente(id)} target="_blank" rel="noreferrer"><img src={linkFotoCliente(id)} alt={`${t} ${i + 1}, foto apagada`} loading="lazy" /></a>)}</div></div>
  )
  return (
    <article className={'adm-pedido s-' + p.status}>
      <div className="adm-pedido-topo"><div><b>P{p.numero}</b> <span className="adm-mudo">{new Date(p.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span></div>{p.status === 'novo' && <span className="adm-selo rosa">Novo</span>}</div>
      <div className="adm-cliente"><strong>{p.quantidade}× {p.produto}</strong></div>
      {fotos('Produto', p.fotos_produto)}
      {fotos('Exemplo', p.fotos_exemplo)}
      {p.detalhes && <p className="adm-obs">{p.detalhes}</p>}
      <dl className="adm-dados">
        <dt>Nome</dt><dd>{p.nome}</dd>
        <dt>WhatsApp</dt><dd>{p.whatsapp}</dd>
        <dt>CPF</dt><dd>{mascaraCpf(p.cpf)}</dd>
        <dt>Endereço</dt><dd>{[p.rua, p.bairro, p.cidade, p.cep && 'CEP ' + mascaraCep(p.cep)].filter(Boolean).join(', ')}</dd>
      </dl>
      <div className="adm-valor"><label><span>Valor combinado (R$)</span><input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" /></label>
        <button className="adm-btn" disabled={ocupado || !mudou || Number.isNaN(v)} onClick={() => fazer('atualizar', { valor: v })}>Salvar</button></div>
      {erro && <p className="adm-erro">{erro}</p>}
      <div className="adm-pedido-acoes">
        <select value={p.status} disabled={ocupado} onChange={(e) => fazer('atualizar', { status: e.target.value })} aria-label="Status">{Object.entries(STATUS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        {tel && <a className="adm-btn whats" href={`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">WhatsApp</a>}
        <button className="adm-btn perigo" disabled={ocupado} onClick={() => confirm(`Apagar o pedido P${p.numero} de vez? Os dados do cliente e as fotos somem.`) && fazer('apagar')}>Apagar</button>
      </div>
    </article>
  )
}
