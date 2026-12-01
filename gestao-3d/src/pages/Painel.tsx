import { useMemo, useState } from 'react'
import { useDB, hoje } from '../store'
import { estoqueInsumo, situacaoManutencao, estoqueFilamento, intervaloMes, mesesAnteriores, resumoPeriodo, totaisVenda, usoImpressoras, vendaAtiva, STATUS } from '../calc'
import { atrasada } from './Vendas'
import { Cabecalho, R$, pct, gramas, mesCurto, mesLongo, dataBR, Vazio } from '../ui'
import Ajuda from '../Ajuda'

export default function Painel() {
  const { db } = useDB()
  const [mes, setMes] = useState(hoje().slice(0, 7))
  const [ini, fim] = intervaloMes(mes)
  const r = useMemo(() => resumoPeriodo(db, ini, fim), [db, ini, fim])

  const serie = useMemo(
    () =>
      mesesAnteriores(mes, 6).map((m) => {
        const [a, b] = intervaloMes(m)
        const x = resumoPeriodo(db, a, b)
        return { mes: m, faturamento: x.faturamento, lucro: x.lucroLiquido }
      }),
    [db, mes],
  )

  const topProdutos = useMemo(() => {
    const mapa = new Map<string, { nome: string; qtd: number; receita: number; lucro: number }>()
    for (const v of r.vendas)
      for (const i of v.itens) {
        const k = i.produtoId || i.descricao
        const e = mapa.get(k) ?? { nome: i.descricao, qtd: 0, receita: 0, lucro: 0 }
        e.qtd += i.qtd
        e.receita += i.qtd * i.precoUnit
        e.lucro += i.qtd * (i.precoUnit - i.custoUnit)
        mapa.set(k, e)
      }
    return [...mapa.values()].sort((a, b) => b.receita - a.receita).slice(0, 5)
  }, [r.vendas])

  const porCanal = useMemo(() => {
    const mapa = new Map<string, { nome: string; pedidos: number; receita: number; lucro: number }>()
    for (const v of r.vendas) {
      const nome = db.canais.find((c) => c.id === v.canalId)?.nome ?? 'Sem canal'
      const t = totaisVenda(v)
      const e = mapa.get(nome) ?? { nome, pedidos: 0, receita: 0, lucro: 0 }
      e.pedidos++
      e.receita += t.receita
      e.lucro += t.lucro
      mapa.set(nome, e)
    }
    return [...mapa.values()].sort((a, b) => b.receita - a.receita)
  }, [r.vendas, db.canais])

  const aReceber = db.vendas.filter((v) => vendaAtiva(v) && !v.pago)
  const totalReceber = aReceber.reduce((s, v) => s + totaisVenda(v).receita, 0)
  const fila = db.vendas
    .filter((v) => v.status === 'producao' || v.status === 'pronto')
    .sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999') || a.data.localeCompare(b.data))
  const atrasados = fila.filter(atrasada)
  const uso = usoImpressoras(db, ini, fim)
  const diasNoMes = Number(fim.slice(8, 10))
  const cfg = db.config
  const temMeta = cfg.metaFaturamento > 0 || cfg.metaLucro > 0
  const mesAtual = mes === hoje().slice(0, 7)
  const fracMes = mesAtual ? Number(hoje().slice(8, 10)) / diasNoMes : 1
  const manut = db.impressoras.map((i) => ({ i, s: situacaoManutencao(db, i) })).filter((x) => x.s.perto)
  const insBaixos = db.insumos.filter((i) => estoqueInsumo(db, i) <= i.minimo && i.minimo > 0)
  const baixos = db.filamentos.map((f) => ({ f, g: estoqueFilamento(db, f) })).filter((x) => x.g <= x.f.minimoG)

  const semDados = db.vendas.length === 0 && db.despesas.length === 0

  return (
    <>
      <Cabecalho titulo="Painel" sub={`Resultado de ${mesLongo(mes)}`}>
        <input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} aria-label="Mês" />
      </Cabecalho>
      <Ajuda pagina="painel" />

      {semDados && (
        <div className="aviso-inicio">
          <strong>Comece por aqui</strong>
          <ol>
            <li><a href="#config">Ajustes</a>: confira preço da energia, consumo da impressora e sua margem.</li>
            <li><a href="#filamentos">Filamentos</a>: cadastre os rolos que você tem e o preço por kg.</li>
            <li><a href="#produtos">Produtos</a>: cadastre suas peças. O sistema calcula o custo e sugere o preço.</li>
            <li><a href="#vendas">Vendas</a> e <a href="#despesas">Despesas</a>: registre no dia a dia, e o painel mostra o lucro.</li>
          </ol>
        </div>
      )}

      <section className="kpis">
        <Kpi rotulo="Faturamento" valor={R$(r.faturamento)} det={`${r.pedidos} pedido${r.pedidos === 1 ? '' : 's'} · ticket ${R$(r.ticket)}`} />
        <Kpi rotulo="Custo das peças" valor={R$(r.custo)} det={`+ ${R$(r.taxas)} taxas · ${R$(r.impostos)} imposto · ${R$(r.envio)} envio`} />
        <Kpi rotulo="Despesas do mês" valor={R$(r.operacionais)} det={r.comprasFilamento ? `+ ${R$(r.comprasFilamento)} em compras de estoque` : 'operacionais'} />
        <Kpi
          rotulo="Lucro líquido"
          valor={R$(r.lucroLiquido)}
          det={`margem ${pct(r.margem)}`}
          tom={r.lucroLiquido < 0 ? 'ruim' : r.lucroLiquido > 0 ? 'bom' : undefined}
          destaque
        />
      </section>

      {temMeta && (
        <section className="cartao metas">
          <h3>Metas de {mesLongo(mes)}</h3>
          <div className="metas-grade">
            {cfg.metaFaturamento > 0 && <Meta rotulo="Faturamento" atual={r.faturamento} meta={cfg.metaFaturamento} frac={fracMes} />}
            {cfg.metaLucro > 0 && <Meta rotulo="Lucro líquido" atual={r.lucroLiquido} meta={cfg.metaLucro} frac={fracMes} />}
          </div>
        </section>
      )}

      <section className="grade-2">
        <div className="cartao">
          <h3>Últimos 6 meses</h3>
          <GraficoMeses dados={serie} />
        </div>
        <div className="cartao">
          <h3>De onde vem e para onde vai</h3>
          <dl className="cascata">
            <div><dt>Faturamento</dt><dd>{R$(r.faturamento)}</dd></div>
            <div><dt>− Custo das peças</dt><dd>{R$(-r.custo)}</dd></div>
            <div><dt>− Taxas dos canais</dt><dd>{R$(-r.taxas)}</dd></div>
            {r.impostos > 0 && <div><dt>− Impostos</dt><dd>{R$(-r.impostos)}</dd></div>}
            <div><dt>− Custo de envio</dt><dd>{R$(-r.envio)}</dd></div>
            <div className="sub"><dt>= Lucro das vendas</dt><dd>{R$(r.lucroVendas)}</dd></div>
            <div><dt>− Despesas operacionais</dt><dd>{R$(-r.operacionais)}</dd></div>
            <div className="total"><dt>= Lucro líquido</dt><dd>{R$(r.lucroLiquido)}</dd></div>
          </dl>
          <p className="nota">
            Saldo de caixa no mês (recebido − tudo que saiu, incluindo filamento comprado): <strong>{R$(r.caixa)}</strong>
          </p>
        </div>
      </section>

      <section className="grade-3">
        <div className="cartao">
          <h3>Mais vendidos no mês</h3>
          {topProdutos.length ? (
            <table className="tabela compacta">
              <thead><tr><th>Produto</th><th className="n">Qtd</th><th className="n">Receita</th><th className="n">Lucro</th></tr></thead>
              <tbody>
                {topProdutos.map((p) => (
                  <tr key={p.nome}><td>{p.nome}</td><td className="n">{p.qtd}</td><td className="n">{R$(p.receita)}</td><td className="n">{R$(p.lucro)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="mudo">Nenhuma venda neste mês.</p>}
        </div>
        <div className="cartao">
          <h3>Por canal de venda</h3>
          {porCanal.length ? (
            <table className="tabela compacta">
              <thead><tr><th>Canal</th><th className="n">Pedidos</th><th className="n">Receita</th><th className="n">Lucro</th></tr></thead>
              <tbody>
                {porCanal.map((c) => (
                  <tr key={c.nome}><td>{c.nome}</td><td className="n">{c.pedidos}</td><td className="n">{R$(c.receita)}</td><td className="n">{R$(c.lucro)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="mudo">Nenhuma venda neste mês.</p>}
        </div>
        <div className="cartao">
          <h3>Atenção</h3>
          <ul className="alertas">
            <li>
              <span className="etiqueta aviso">A receber</span> {aReceber.length} pedido{aReceber.length === 1 ? '' : 's'} · <strong>{R$(totalReceber)}</strong>
            </li>
            <li>
              <span className="etiqueta info">Na fila</span> {fila.length} pedido{fila.length === 1 ? '' : 's'} em produção ou pronto{fila.length === 1 ? '' : 's'}
            </li>
            {atrasados.length > 0 && (
              <li><span className="etiqueta ruim">Atrasados</span> {atrasados.length === 1 ? '1 pedido passou do prazo' : `${atrasados.length} pedidos passaram do prazo`}</li>
            )}
            {fila.slice(0, 5).map((v) => (
              <li key={v.id} className={'sub' + (atrasada(v) ? ' ruim' : '')}>
                #{v.numero} {v.cliente || 'Sem nome'} · {STATUS[v.status]}{v.prazo ? ` · entrega ${dataBR(v.prazo).slice(0, 5)}` : ''}
              </li>
            ))}
            {db.vendas.some((v) => v.origem === 'site' && v.status === 'orcamento') && (
              <li><a href="#vendas" className="sem-link"><span className="etiqueta info">🛒 Site</span> {db.vendas.filter((v) => v.origem === 'site' && v.status === 'orcamento').length} pedido(s) do site esperando resposta</a></li>
            )}
            {manut.map(({ i, s }) => (
              <li key={i.id}><a href="#producao" className="sem-link"><span className={'etiqueta ' + (s.vencida ? 'ruim' : 'aviso')}>Manutenção</span> {i.nome}: {s.vencida ? 'vencida' : `faltam ${Math.round(s.faltam)} h`}</a></li>
            ))}
            {insBaixos.map((i) => (
              <li key={i.id}><span className="etiqueta ruim">Acabando</span> {i.nome}: {estoqueInsumo(db, i)} {i.unidade}</li>
            ))}
            {baixos.length === 0 ? (
              <li><span className="etiqueta bom">Estoque</span> filamentos acima do mínimo</li>
            ) : (
              baixos.map(({ f, g }) => (
                <li key={f.id}><span className="etiqueta ruim">Estoque baixo</span> {f.material} {f.cor}: {gramas(g)}</li>
              ))
            )}
          </ul>
        </div>
        {db.impressoras.length > 0 && (
          <div className="cartao">
            <h3>Uso das impressoras no mês</h3>
            <ul className="barras-h">
              {[...db.impressoras.map((i) => ({ id: i.id, nome: i.nome })), ...(uso.get('') ? [{ id: '', nome: 'Sem impressora definida' }] : [])].map((i) => {
                const h = uso.get(i.id) ?? 0
                const capacidade = diasNoMes * 24
                return (
                  <li key={i.id}>
                    <div className="barras-h-rot"><span>{i.nome}</span><strong>{h.toFixed(1).replace('.', ',')} h</strong></div>
                    <div className="barras-h-trilho"><span style={{ width: `${Math.min(100, (h / capacidade) * 100)}%` }} /></div>
                    {i.id && <small className="mudo">{pct(h / capacidade)} do tempo do mês</small>}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </section>
      {semDados && <Vazio titulo="Ainda sem movimentação" texto="Os números aparecem assim que você registrar a primeira venda ou despesa." />}
    </>
  )
}

function Meta({ rotulo, atual, meta, frac }: { rotulo: string; atual: number; meta: number; frac: number }) {
  const p = meta > 0 ? atual / meta : 0
  const esperado = meta * frac
  const noRitmo = atual >= esperado
  return (
    <div className="meta">
      <div className="barras-h-rot"><span>{rotulo}</span><strong>{R$(atual)} <small className="mudo">de {R$(meta)}</small></strong></div>
      <div className="meta-trilho" role="meter" aria-valuemin={0} aria-valuemax={meta} aria-valuenow={Math.max(0, atual)} aria-label={rotulo}>
        <span className={p >= 1 ? 'feita' : ''} style={{ width: `${Math.max(0, Math.min(100, p * 100))}%` }} />
        {frac < 1 && <i style={{ left: `${frac * 100}%` }} title="Onde deveria estar hoje" />}
      </div>
      <small className={p >= 1 ? 'bom' : noRitmo ? 'mudo' : 'ruim'}>
        {p >= 1 ? '✓ Meta batida!' : `${pct(p)} · ${noRitmo ? 'no ritmo' : `faltam ${R$(esperado - atual)} para estar no ritmo`}`}
      </small>
    </div>
  )
}

function Kpi({ rotulo, valor, det, tom, destaque }: { rotulo: string; valor: string; det: string; tom?: 'bom' | 'ruim'; destaque?: boolean }) {
  return (
    <div className={'kpi' + (destaque ? ' destaque' : '')}>
      <span className="kpi-rotulo">{rotulo}</span>
      <strong className={'kpi-valor' + (tom ? ' ' + tom : '')}>{valor}</strong>
      <span className="kpi-det">{det}</span>
    </div>
  )
}

function GraficoMeses({ dados }: { dados: { mes: string; faturamento: number; lucro: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 560, H = 220, padL = 8, padR = 8, padT = 12, padB = 26
  const max = Math.max(1, ...dados.flatMap((d) => [d.faturamento, d.lucro]))
  const min = Math.min(0, ...dados.map((d) => d.lucro))
  const y = (v: number) => padT + ((max - v) / (max - min)) * (H - padT - padB)
  const banda = (W - padL - padR) / dados.length
  const bw = Math.min(26, banda * 0.3)
  const zero = y(0)
  const barra = (x: number, v: number) => {
    const top = Math.min(y(v), zero), h = Math.max(Math.abs(y(v) - zero), v === 0 ? 0 : 2)
    const r = Math.min(4, h / 2, bw / 2)
    // cantos arredondados só na ponta (longe da linha zero)
    if (v >= 0)
      return `M${x},${top + h} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${top + h} Z`
    return `M${x},${top} V${top + h - r} Q${x},${top + h} ${x + r},${top + h} H${x + bw - r} Q${x + bw},${top + h} ${x + bw},${top + h - r} V${top} Z`
  }
  const ticks = [max, max / 2, 0].concat(min < 0 ? [min] : [])
  const h = hover != null ? dados[hover] : null
  return (
    <div className="grafico">
      <div className="legenda">
        <span><i className="s1" /> Faturamento</span>
        <span><i className="s2" /> Lucro líquido</span>
      </div>
      <div className="grafico-area">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Faturamento e lucro líquido dos últimos 6 meses" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} className={t === 0 ? 'eixo' : 'grade'} />
              {t !== 0 && <text x={W - padR} y={y(t) - 4} textAnchor="end" className="tick">{R$(t).replace(/,\d\d$/, '')}</text>}
            </g>
          ))}
          {dados.map((d, i) => {
            const cx = padL + banda * i + banda / 2
            return (
              <g key={d.mes} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
                <rect x={padL + banda * i} y={0} width={banda} height={H} className={'alvo' + (hover === i ? ' on' : '')} />
                <path d={barra(cx - bw - 1, d.faturamento)} className="s1" />
                <path d={barra(cx + 1, d.lucro)} className="s2" />
                <text x={cx} y={H - 8} textAnchor="middle" className="tick">{mesCurto(d.mes)}</text>
              </g>
            )
          })}
        </svg>
        {h && hover != null && (
          <div className="tooltip" style={{ left: `${((hover + 0.5) / dados.length) * 100}%`, transform: `translateX(${hover === 0 ? '-20%' : hover === dados.length - 1 ? '-80%' : '-50%'})` }}>
            <strong>{mesLongo(h.mes)}</strong>
            <span><i className="s1" /> Faturamento <b>{R$(h.faturamento)}</b></span>
            <span><i className="s2" /> Lucro líquido <b>{R$(h.lucro)}</b></span>
          </div>
        )}
      </div>
      <details className="tabela-dados">
        <summary>Ver em tabela</summary>
        <table className="tabela compacta">
          <thead><tr><th>Mês</th><th className="n">Faturamento</th><th className="n">Lucro líquido</th></tr></thead>
          <tbody>{dados.map((d) => <tr key={d.mes}><td>{mesCurto(d.mes)}</td><td className="n">{R$(d.faturamento)}</td><td className="n">{R$(d.lucro)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}
