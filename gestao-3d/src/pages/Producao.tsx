import { useMemo, useState } from 'react'
import { useDB, uid, hoje, salvar, remover } from '../store'
import { custoFalha, filaPorImpressora, MOTIVOS_FALHA, pesoTotal, nomeMateriais, situacaoManutencao, taxaFalhaReal, totaisVenda, intervaloMes } from '../calc'
import type { Falha, Impressora, StatusVenda, Venda } from '../types'
import { Cabecalho, Campo, Modal, Num, R$, pct, dataBR, gramas, Vazio, confirmar } from '../ui'
import Ajuda from '../Ajuda'
import { abrirWhats, msgPronto } from '../whatsapp'
import { atrasada } from './Vendas'

const ABAS = [
  { id: 'fila', nome: 'Fila de produção' },
  { id: 'falhas', nome: 'Falhas' },
  { id: 'manutencao', nome: 'Manutenção' },
] as const

export default function Producao() {
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>(() => {
    try { return (sessionStorage.getItem('g3d:aba-producao') as never) || 'fila' } catch { return 'fila' }
  })
  const trocar = (a: typeof aba) => {
    setAba(a)
    try { sessionStorage.setItem('g3d:aba-producao', a) } catch { /* ignora */ }
  }
  return (
    <>
      <Cabecalho titulo="Produção" sub="O que imprimir, o que deu errado e quando cuidar das impressoras" />
      <Ajuda pagina="producao" />
      <div className="abas" role="tablist">
        {ABAS.map((a) => <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? 'ativa' : ''} onClick={() => trocar(a.id)}>{a.nome}</button>)}
      </div>
      {aba === 'fila' && <Fila />}
      {aba === 'falhas' && <Falhas />}
      {aba === 'manutencao' && <Manutencao />}
    </>
  )
}

/* ---------- fila ---------- */
function rotuloPrazo(v: Venda) {
  if (!v.prazo) return null
  const dias = Math.round((Date.parse(v.prazo) - Date.parse(hoje())) / 86400000)
  if (dias < 0) return <span className="etiqueta ruim">atrasado {-dias}d</span>
  if (dias === 0) return <span className="etiqueta aviso">entrega hoje</span>
  if (dias === 1) return <span className="etiqueta aviso">entrega amanhã</span>
  return <span className="etiqueta info">entrega {dataBR(v.prazo).slice(0, 5)}</span>
}

function Fila() {
  const { db, update } = useDB()
  const mover = (v: Venda, status: StatusVenda) => update((d) => salvar(d, 'vendas', { ...v, status }))
  const ordenar = (a: Venda, b: Venda) => (a.prazo || '9999').localeCompare(b.prazo || '9999') || a.data.localeCompare(b.data)
  const semana = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  const colunas: { status: StatusVenda; titulo: string; dica: string; vendas: Venda[] }[] = [
    { status: 'orcamento', titulo: 'Orçamentos', dica: 'Aguardando o cliente confirmar', vendas: db.vendas.filter((v) => v.status === 'orcamento').sort(ordenar) },
    { status: 'producao', titulo: 'A imprimir', dica: 'Confirmados, na fila das impressoras', vendas: db.vendas.filter((v) => v.status === 'producao').sort(ordenar) },
    { status: 'pronto', titulo: 'Prontos', dica: 'Impressos, esperando entrega', vendas: db.vendas.filter((v) => v.status === 'pronto').sort(ordenar) },
    { status: 'entregue', titulo: 'Entregues (7 dias)', dica: 'Finalizados recentemente', vendas: db.vendas.filter((v) => v.status === 'entregue' && v.data >= semana).sort((a, b) => b.data.localeCompare(a.data)) },
  ]
  const fila = filaPorImpressora(db)
  const nomeImp = (id: string) => db.impressoras.find((i) => i.id === id)?.nome ?? 'Sem impressora definida'
  const proximo: Partial<Record<StatusVenda, [StatusVenda, string]>> = { orcamento: ['producao', 'Confirmar pedido'], producao: ['pronto', 'Ficou pronto'], pronto: ['entregue', 'Foi entregue'] }

  return (
    <>
      {fila.size > 0 && (
        <div className="cartao fila-resumo">
          <strong>Tempo de impressão na fila</strong>
          <div className="fila-imps">
            {[...fila.entries()].map(([id, h]) => {
              const fim = new Date(Date.now() + h * 3600000)
              return (
                <div key={id || 'x'}>
                  <span>{nomeImp(id)}</span>
                  <b>{h.toFixed(1).replace('.', ',')} h</b>
                  <small className="mudo">rodando sem parar, termina {fim.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' })} às {fim.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small>
                </div>
              )
            })}
          </div>
        </div>
      )}
      <div className="kanban">
        {colunas.map((c) => (
          <section key={c.status} className={'coluna c-' + c.status}>
            <header><strong>{c.titulo}</strong><span className="contador">{c.vendas.length}</span></header>
            <small className="mudo">{c.dica}</small>
            {c.vendas.length === 0 && <p className="mudo vazio-col">Nada aqui</p>}
            {c.vendas.map((v) => {
              const t = totaisVenda(v)
              const horas = v.itens.reduce((s, i) => s + i.qtd * (i.horas || 0), 0)
              return (
                <article key={v.id} className={'card-pedido' + (atrasada(v) ? ' atrasado' : '')}>
                  <div className="card-topo">
                    <a href={'#vendas?q=' + encodeURIComponent(String(v.numero))}><b>#{v.numero}</b> {v.cliente || 'Sem nome'}</a>
                    {rotuloPrazo(v)}
                  </div>
                  <ul>
                    {v.itens.map((i) => (
                      <li key={i.id}>{i.qtd}× {i.descricao} <small className="mudo">{nomeMateriais(db, i.materiais)}{i.impressoraId ? ' · ' + nomeImp(i.impressoraId) : ''}</small></li>
                    ))}
                  </ul>
                  <div className="card-rodape">
                    <small className="mudo">{horas ? `${horas.toFixed(1).replace('.', ',')} h · ` : ''}{R$(t.receita)} · <span className={v.pago ? 'bom' : 'ruim'}>{v.pago ? 'pago' : 'a receber'}</span></small>
                    <div className="linha-botoes">
                      {c.status === 'pronto' && <button className="btn mini whats" onClick={() => abrirWhats(v.contato, msgPronto(db, v))} title="Avisar o cliente pelo WhatsApp">💬</button>}
                      {proximo[c.status] && <button className="btn mini primario" onClick={() => mover(v, proximo[c.status]![0])}>{proximo[c.status]![1]}</button>}
                    </div>
                  </div>
                </article>
              )
            })}
          </section>
        ))}
      </div>
    </>
  )
}

/* ---------- falhas ---------- */
function Falhas() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Falha | null>(null)
  const [mes, setMes] = useState(hoje().slice(0, 7))
  const [ini, fim] = intervaloMes(mes)
  const novo = (): Falha => ({ id: uid(), data: hoje(), impressoraId: db.impressoras[0]?.id ?? '', materiais: db.filamentos[0] ? [{ filamentoId: db.filamentos[0].id, gramas: 0 }] : [], horas: 0, motivo: MOTIVOS_FALHA[0], descricao: '' })
  const doMes = db.falhas.filter((f) => f.data >= ini && f.data <= fim).sort((a, b) => b.data.localeCompare(a.data))
  const realMes = taxaFalhaReal(db, ini, fim)
  const realTudo = taxaFalhaReal(db)
  const perdaMes = doMes.reduce((s, f) => s + custoFalha(db, f), 0)
  const motivos = useMemo(() => {
    const m = new Map<string, number>()
    for (const f of db.falhas) m.set(f.motivo, (m.get(f.motivo) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [db.falhas])
  const cfgTaxa = db.config.taxaFalhaPct / 100

  return (
    <>
      <div className="sub-cab">
        <input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} aria-label="Mês" style={{ width: 'auto' }} />
        <button className="btn primario" onClick={() => setEditando(novo())}>+ Registrar falha</button>
      </div>
      <section className="kpis">
        <div className="kpi"><span className="kpi-rotulo">Falhas no mês</span><strong className="kpi-valor">{doMes.length}</strong><span className="kpi-det">{gramas(realMes.perdidas)} de filamento perdidos</span></div>
        <div className="kpi"><span className="kpi-rotulo">Prejuízo com falhas</span><strong className="kpi-valor">{R$(perdaMes)}</strong><span className="kpi-det">filamento + energia + máquina</span></div>
        <div className="kpi"><span className="kpi-rotulo">Taxa de falha real</span><strong className="kpi-valor">{pct(realTudo.taxa)}</strong><span className="kpi-det">desde o começo · no mês {pct(realMes.taxa)}</span></div>
        <div className={'kpi' + (realTudo.perdidas > 0 && Math.abs(realTudo.taxa - cfgTaxa) > 0.02 ? ' destaque' : '')}>
          <span className="kpi-rotulo">Taxa usada nos preços</span><strong className="kpi-valor">{pct(cfgTaxa)}</strong>
          <span className="kpi-det">
            {realTudo.perdidas === 0 ? 'registre falhas para comparar' : realTudo.taxa > cfgTaxa + 0.02 ? 'abaixo do real: seus preços estão baixos' : realTudo.taxa < cfgTaxa - 0.02 ? 'acima do real: dá para baixar' : 'próxima do real 👍'}
          </span>
          {realTudo.perdidas > 0 && Math.abs(realTudo.taxa - cfgTaxa) > 0.02 && (
            <button className="btn mini" style={{ marginTop: 6, alignSelf: 'flex-start' }} onClick={() => update((d) => ({ ...d, config: { ...d.config, taxaFalhaPct: Math.round(realTudo.taxa * 1000) / 10 } }))}>
              Usar {pct(realTudo.taxa)} nos preços
            </button>
          )}
        </div>
      </section>
      {db.falhas.length === 0 ? (
        <Vazio titulo="Nenhuma falha registrada" texto="Quando uma impressão der errado (descolou, entupiu, espaguete…), registre aqui. O filamento perdido sai do estoque e o sistema calcula sua taxa de falha real para acertar os preços." acao={<button className="btn primario" onClick={() => setEditando(novo())}>Registrar falha</button>} />
      ) : (
        <div className="grade-desp">
          <div className="cartao sem-pad">
            <div className="rolagem">
              <table className="tabela">
                <thead><tr><th>Data</th><th>Motivo</th><th>Impressora</th><th className="n">Perdido</th><th className="n">Prejuízo</th></tr></thead>
                <tbody>
                  {doMes.length === 0 && <tr><td colSpan={5} className="mudo">Nenhuma falha neste mês. 🎉</td></tr>}
                  {doMes.map((f) => (
                    <tr key={f.id} className="clicavel" onClick={() => setEditando(f)}>
                      <td>{dataBR(f.data)}</td>
                      <td>{f.motivo}{f.descricao && <small className="bloco mudo">{f.descricao}</small>}</td>
                      <td>{db.impressoras.find((i) => i.id === f.impressoraId)?.nome ?? '—'}</td>
                      <td className="n">{gramas(pesoTotal(f.materiais))} · {String(f.horas).replace('.', ',')} h</td>
                      <td className="n">{R$(custoFalha(db, f))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="cartao">
            <h3>Motivos mais comuns</h3>
            <ul className="barras-h">
              {motivos.map(([m, n]) => (
                <li key={m}>
                  <div className="barras-h-rot"><span>{m}</span><strong>{n}×</strong></div>
                  <div className="barras-h-trilho"><span style={{ width: `${(n / motivos[0][1]) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
            <p className="nota">O custo das falhas já está coberto pela "taxa de falha" que entra no preço de cada peça. Por isso ele não reduz o lucro do mês de novo.</p>
          </div>
        </div>
      )}
      {editando && (
        <FormFalha
          inicial={editando}
          existe={db.falhas.some((x) => x.id === editando.id)}
          onClose={() => setEditando(null)}
          onSalvar={(f) => { update((d) => salvar(d, 'falhas', f)); setEditando(null) }}
          onExcluir={() => { if (confirmar('Excluir este registro de falha? O filamento volta para o estoque.')) { update((d) => remover(d, 'falhas', editando.id)); setEditando(null) } }}
        />
      )}
    </>
  )
}

function FormFalha({ inicial, existe, onClose, onSalvar, onExcluir }: { inicial: Falha; existe: boolean; onClose: () => void; onSalvar: (f: Falha) => void; onExcluir: () => void }) {
  const { db } = useDB()
  const [f, setF] = useState(inicial)
  const set = (c: Partial<Falha>) => setF((x) => ({ ...x, ...c }))
  const setMat = (idx: number, c: Partial<Falha['materiais'][number]>) => set({ materiais: f.materiais.map((m, i) => (i === idx ? { ...m, ...c } : m)) })
  return (
    <Modal
      titulo={existe ? 'Editar falha' : 'Registrar falha'}
      onClose={onClose}
      rodape={<>{existe && <button className="btn perigo" onClick={onExcluir}>Excluir</button>}<span className="espaco" /><button className="btn" onClick={onClose}>Cancelar</button><button className="btn primario" onClick={() => onSalvar(f)}>Salvar</button></>}
    >
      <div className="form-grade">
        <Campo label="Data"><input type="date" value={f.data} onChange={(e) => set({ data: e.target.value })} /></Campo>
        <Campo label="O que aconteceu"><select value={f.motivo} onChange={(e) => set({ motivo: e.target.value })}>{MOTIVOS_FALHA.map((m) => <option key={m}>{m}</option>)}</select></Campo>
        {db.impressoras.length > 0 && (
          <Campo label="Impressora"><select value={f.impressoraId} onChange={(e) => set({ impressoraId: e.target.value })}><option value="">—</option>{db.impressoras.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></Campo>
        )}
        <Campo label="Horas que imprimiu até falhar"><Num value={f.horas} onChange={(n) => set({ horas: n })} /></Campo>
      </div>
      <div className="materiais" style={{ marginTop: 12 }}>
        <div className="materiais-cab"><span>Filamento perdido</span></div>
        {f.materiais.map((m, idx) => (
          <div className="material" key={idx}>
            <select value={m.filamentoId} onChange={(e) => setMat(idx, { filamentoId: e.target.value })} aria-label="Filamento">
              <option value="">— escolha —</option>
              {db.filamentos.map((x) => <option key={x.id} value={x.id}>{x.material} {x.cor}</option>)}
            </select>
            <label className="com-sufixo"><Num value={m.gramas} onChange={(n) => setMat(idx, { gramas: n })} /><span>g</span></label>
            <button type="button" className="btn-icone" aria-label="Remover" onClick={() => set({ materiais: f.materiais.filter((_, i) => i !== idx) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn mini" onClick={() => set({ materiais: [...f.materiais, { filamentoId: db.filamentos[0]?.id ?? '', gramas: 0 }] })}>+ Filamento</button>
      </div>
      <Campo label="Detalhes (opcional)" largo><input value={f.descricao} onChange={(e) => set({ descricao: e.target.value })} placeholder="Ex.: pedido #12, faltou cola na mesa" /></Campo>
      <p className="nota">Prejuízo estimado: <strong>{R$(custoFalha(db, f))}</strong>. O filamento perdido sai do estoque.</p>
    </Modal>
  )
}

/* ---------- manutenção ---------- */
function Manutencao() {
  const { db, update } = useDB()
  const [registrando, setRegistrando] = useState<Impressora | null>(null)
  if (db.impressoras.length === 0)
    return <Vazio titulo="Nenhuma impressora cadastrada" texto="Cadastre suas impressoras em Ajustes para acompanhar as horas de uso e receber aviso de manutenção." acao={<a className="btn primario" href="#config">Ir para Ajustes</a>} />
  return (
    <>
      <div className="cards-fil">
        {db.impressoras.map((imp) => {
          const s = situacaoManutencao(db, imp)
          const frac = s.intervalo ? Math.min(1, s.horasDesde / s.intervalo) : 0
          return (
            <div key={imp.id} className={'cartao fil' + (s.vencida ? ' baixo' : '')}>
              <div className="fil-topo">
                <div><strong>{imp.nome}</strong><small className="bloco mudo">{Math.round(s.total).toLocaleString('pt-BR')} h impressas no total{imp.vidaUtilHoras ? ` · ${pct(s.total / imp.vidaUtilHoras)} da vida útil` : ''}</small></div>
                {s.vencida ? <span className="etiqueta ruim">Manutenção vencida</span> : s.perto ? <span className="etiqueta aviso">Manutenção em breve</span> : s.intervalo ? <span className="etiqueta bom">Em dia</span> : null}
              </div>
              <div className="fil-num">{s.horasDesde.toFixed(0)} h <small className="mudo" style={{ fontSize: 14, fontWeight: 500 }}>desde a última manutenção</small></div>
              {s.intervalo > 0 ? (
                <>
                  <div className="barra"><span style={{ width: `${frac * 100}%`, background: s.vencida ? 'var(--ruim)' : s.perto ? 'var(--aviso)' : undefined }} /></div>
                  <small className="mudo">{s.vencida ? `passou ${Math.round(-s.faltam)} h do intervalo de ${s.intervalo} h` : `faltam ${Math.round(s.faltam)} h (a cada ${s.intervalo} h)`}</small>
                </>
              ) : (
                <small className="mudo">Defina "avisar manutenção a cada (h)" em Ajustes → Impressoras.</small>
              )}
              <small className="mudo">Última: {s.ultima ? `${dataBR(s.ultima.data)} · ${s.ultima.descricao || 'manutenção'}` : 'nenhuma registrada'}</small>
              <div className="fil-acoes"><button className="btn" onClick={() => setRegistrando(imp)}>+ Registrar manutenção</button></div>
              {s.historico.length > 1 && (
                <details className="ajuda"><summary>Histórico ({s.historico.length})</summary>
                  <ul className="historico">{s.historico.map((d) => <li key={d.id}>{dataBR(d.data)} · {d.descricao || 'manutenção'} · {R$(d.valor)}</li>)}</ul>
                </details>
              )}
            </div>
          )
        })}
      </div>
      <p className="nota">As horas vêm dos pedidos (tempo de impressão × quantidade) e das falhas registradas. Manutenções com custo aparecem em Despesas.</p>
      {registrando && <FormManutencao imp={registrando} onClose={() => setRegistrando(null)} onSalvar={(desc, valor, data) => {
        update((d) => salvar(d, 'despesas', { id: uid(), data, categoria: 'Manutenção / peças', descricao: desc, valor, impressoraId: registrando.id }))
        setRegistrando(null)
      }} />}
    </>
  )
}

function FormManutencao({ imp, onClose, onSalvar }: { imp: Impressora; onClose: () => void; onSalvar: (desc: string, valor: number, data: string) => void }) {
  const [desc, setDesc] = useState('')
  const [valor, setValor] = useState(0)
  const [data, setData] = useState(hoje())
  const sugestoes = ['Limpeza e lubrificação', 'Troca de bico', 'Troca de correia', 'Troca da mesa / PEI', 'Calibração', 'Limpeza do extrusor']
  return (
    <Modal titulo={`Manutenção: ${imp.nome}`} onClose={onClose}
      rodape={<><span className="espaco" /><button className="btn" onClick={onClose}>Cancelar</button><button className="btn primario" onClick={() => onSalvar(desc.trim() || 'Manutenção', valor, data)}>Registrar</button></>}>
      <div className="form-grade">
        <Campo label="O que foi feito" largo>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} list="sug-manut" placeholder="Ex.: troca de bico 0.4" autoFocus />
          <datalist id="sug-manut">{sugestoes.map((x) => <option key={x} value={x} />)}</datalist>
        </Campo>
        <Campo label="Custo (R$)" dica="Peças compradas. 0 se foi só limpeza"><Num value={valor} onChange={setValor} /></Campo>
        <Campo label="Data"><input type="date" value={data} onChange={(e) => setData(e.target.value)} /></Campo>
      </div>
      <p className="nota">A contagem de horas até a próxima manutenção recomeça a partir desta data. O custo aparece em Despesas, mas não reduz o lucro do mês: ele já está previsto no "custo de manutenção por hora" da impressora, que entra no preço de cada peça.</p>
    </Modal>
  )
}
