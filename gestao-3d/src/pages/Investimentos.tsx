import { useMemo, useState } from 'react'
import { useDB, uid, hoje, salvar, remover } from '../store'
import { investimentoTotal, intervaloMes, mesesAnteriores, resumoPeriodo } from '../calc'
import type { Investimento } from '../types'
import { Cabecalho, Campo, Modal, Num, R$, pct, dataBR, Vazio, confirmar } from '../ui'
import Ajuda from '../Ajuda'

const CATS = ['Impressora', 'Ferramentas e acessórios', 'Estoque inicial', 'Móveis e estrutura', 'Computador / software', 'Reforma / instalação', 'Outros']

export default function Investimentos() {
  const { db, update } = useDB()
  const [editando, setEditando] = useState<Investimento | null>(null)
  const inv = investimentoTotal(db)
  const novo = (): Investimento => ({ id: uid(), data: hoje(), categoria: 'Ferramentas e acessórios', descricao: '', valor: 0 })

  const r = useMemo(() => {
    const tudo = resumoPeriodo(db, '0000-01-01', '9999-12-31')
    // média de lucro dos 3 últimos meses fechados
    const meses = mesesAnteriores(hoje().slice(0, 7), 4).slice(0, 3)
    const lucros = meses.map((m) => {
      const [a, b] = intervaloMes(m)
      return resumoPeriodo(db, a, b).lucroLiquido
    })
    const comDados = lucros.filter((_, i) => db.vendas.some((v) => v.data.startsWith(meses[i])))
    const media = comDados.length ? comDados.reduce((s, x) => s + x, 0) / comDados.length : 0
    return { lucro: tudo.lucroLiquido, media, mesesMedia: comDados.length }
  }, [db])

  const falta = Math.max(0, inv.total - r.lucro)
  const retorno = inv.total > 0 ? r.lucro / inv.total : 0
  const mesesPrev = r.media > 0 ? Math.ceil(falta / r.media) : NaN
  const porCat = CATS.map((c) => ({ c, v: inv.itens.filter((x) => x.categoria === c).reduce((s, x) => s + x.valor, 0) })).filter((x) => x.v > 0)
  const quando = (n: number) => {
    const d = new Date()
    d.setMonth(d.getMonth() + n)
    return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  }

  return (
    <>
      <Cabecalho titulo="Investimentos" sub="Quanto foi investido para montar a loja e quanto já voltou">
        <button className="btn primario" onClick={() => setEditando(novo())}>+ Novo investimento</button>
      </Cabecalho>
      <Ajuda pagina="investimentos" />

      <section className="kpis">
        <div className="kpi"><span className="kpi-rotulo">Total investido</span><strong className="kpi-valor">{R$(inv.total)}</strong><span className="kpi-det">{inv.itens.length} itens</span></div>
        <div className="kpi"><span className="kpi-rotulo">Lucro líquido acumulado</span><strong className={'kpi-valor ' + (r.lucro < 0 ? 'ruim' : '')}>{R$(r.lucro)}</strong><span className="kpi-det">desde a primeira venda</span></div>
        <div className="kpi"><span className="kpi-rotulo">Falta recuperar</span><strong className="kpi-valor">{R$(falta)}</strong><span className="kpi-det">{falta === 0 && inv.total > 0 ? 'investimento pago!' : `${pct(Math.max(0, retorno))} já voltou`}</span></div>
        <div className="kpi destaque">
          <span className="kpi-rotulo">Previsão para se pagar</span>
          <strong className="kpi-valor">{falta === 0 ? (inv.total > 0 ? '✓ Pago' : '—') : Number.isFinite(mesesPrev) ? `${mesesPrev} ${mesesPrev === 1 ? 'mês' : 'meses'}` : '—'}</strong>
          <span className="kpi-det">
            {falta === 0 ? 'tudo que entra agora é lucro' : Number.isFinite(mesesPrev) ? `por volta de ${quando(mesesPrev)} · média ${R$(r.media)}/mês` : 'precisa de meses com lucro para prever'}
          </span>
        </div>
      </section>

      {inv.total > 0 && (
        <section className="cartao metas">
          <h3>Retorno do investimento</h3>
          <div className="meta-trilho grande" role="meter" aria-valuemin={0} aria-valuemax={inv.total} aria-valuenow={Math.max(0, r.lucro)} aria-label="Retorno">
            <span className={retorno >= 1 ? 'feita' : ''} style={{ width: `${Math.max(0, Math.min(100, retorno * 100))}%` }} />
          </div>
          <p className="nota">
            {R$(Math.max(0, r.lucro))} de {R$(inv.total)} recuperados. A previsão usa a média de lucro líquido dos últimos {r.mesesMedia || 3} meses fechados.
          </p>
        </section>
      )}

      {inv.itens.length === 0 ? (
        <Vazio
          titulo="Nenhum investimento registrado"
          texto="Registre o que foi comprado para montar a loja: impressoras, ferramentas, mesa, estoque inicial… O valor pago nas impressoras é informado em Ajustes → Impressoras e aparece aqui sozinho."
          acao={<div className="linha-botoes" style={{ justifyContent: 'center' }}><button className="btn primario" onClick={() => setEditando(novo())}>Registrar investimento</button><a className="btn" href="#config">Cadastrar impressoras</a></div>}
        />
      ) : (
        <div className="grade-desp">
          <div className="cartao sem-pad">
            <div className="rolagem">
              <table className="tabela">
                <thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th className="n">Valor</th></tr></thead>
                <tbody>
                  {inv.itens.map((x) => (
                    <tr key={x.id} className="clicavel" onClick={() => (x.auto ? (location.hash = 'config') : setEditando(db.investimentos.find((i) => i.id === x.id)!))}>
                      <td>{x.data ? dataBR(x.data) : <span className="mudo">—</span>}</td>
                      <td>{x.categoria}{x.auto && <small className="bloco mudo">editar em Ajustes</small>}</td>
                      <td>{x.descricao || <span className="mudo">—</span>}</td>
                      <td className="n">{R$(x.valor)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td colSpan={3}>Total investido</td><td className="n">{R$(inv.total)}</td></tr></tfoot>
              </table>
            </div>
          </div>
          <div className="cartao">
            <h3>Por categoria</h3>
            <ul className="barras-h">
              {porCat.map(({ c, v }) => (
                <li key={c}>
                  <div className="barras-h-rot"><span>{c}</span><strong>{R$(v)}</strong></div>
                  <div className="barras-h-trilho"><span style={{ width: `${(v / inv.total) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
            <p className="nota">Investimento não entra como despesa do mês: o desgaste das impressoras já entra no custo de cada peça (valor pago ÷ vida útil).</p>
          </div>
        </div>
      )}

      {editando && (
        <FormInvestimento
          inicial={editando}
          existe={db.investimentos.some((x) => x.id === editando.id)}
          onClose={() => setEditando(null)}
          onSalvar={(x) => { update((d) => salvar(d, 'investimentos', x)); setEditando(null) }}
          onExcluir={() => {
            if (confirmar('Excluir este investimento?')) { update((d) => remover(d, 'investimentos', editando.id)); setEditando(null) }
          }}
        />
      )}
    </>
  )
}

function FormInvestimento({ inicial, existe, onClose, onSalvar, onExcluir }: { inicial: Investimento; existe: boolean; onClose: () => void; onSalvar: (x: Investimento) => void; onExcluir: () => void }) {
  const [x, setX] = useState(inicial)
  const set = (c: Partial<Investimento>) => setX((v) => ({ ...v, ...c }))
  return (
    <Modal
      titulo={existe ? 'Editar investimento' : 'Novo investimento'}
      onClose={onClose}
      rodape={
        <>
          {existe && <button className="btn perigo" onClick={onExcluir}>Excluir</button>}
          <span className="espaco" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primario" disabled={!x.valor} onClick={() => onSalvar(x)}>Salvar</button>
        </>
      }
    >
      <div className="form-grade">
        <Campo label="Categoria"><select value={x.categoria} onChange={(e) => set({ categoria: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Campo>
        <Campo label="Valor (R$)"><Num value={x.valor} onChange={(n) => set({ valor: n })} autoFocus /></Campo>
        <Campo label="Data"><input type="date" value={x.data} onChange={(e) => set({ data: e.target.value })} /></Campo>
        <Campo label="Descrição"><input value={x.descricao} onChange={(e) => set({ descricao: e.target.value })} placeholder="Ex.: kit de espátulas e alicates" /></Campo>
      </div>
      {x.categoria === 'Impressora' && <p className="nota">Dica: cadastre a impressora em Ajustes → Impressoras com o valor pago. Assim ela entra aqui e o custo por hora é calculado sozinho.</p>}
    </Modal>
  )
}
