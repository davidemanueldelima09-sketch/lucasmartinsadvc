import { useState } from 'react'
import { useDB } from './store'
import { custoProducao, precoSugerido, type ParamCusto } from './calc'
import { Campo, Num, R$, pct } from './ui'

/** custo detalhado + preço sugerido por canal + para onde vai o dinheiro do preço */
export default function PainelCalculo({ param, preco, setPreco }: { param: ParamCusto; preco: number; setPreco: (n: number) => void }) {
  const { db } = useDB()
  const cfg = db.config
  const [margem, setMargem] = useState(cfg.margemPadraoPct)
  const [canalId, setCanalId] = useState('')
  const c = custoProducao(db, param)
  const imp = db.impressoras.find((i) => i.id === param.impressoraId)
  const watts = imp ? imp.watts : cfg.impressoraWatts
  const custoHora = imp ? imp.custoHora : cfg.custoHoraMaquina
  const kwh = (param.horas * watts) / 1000
  const canal = db.canais.find((k) => k.id === canalId)
  const imposto = cfg.impostoPct || 0

  // para onde vai o preço escolhido
  const taxa = preco > 0 ? preco * ((canal?.taxaPct || 0) / 100) + (canal?.taxaFixa || 0) : 0
  const impostoR = preco * (imposto / 100)
  const lucro = preco - c.total - taxa - impostoR
  const partes = [
    { nome: 'Custo de produção', valor: c.total, cls: 'p-custo' },
    { nome: canal ? `Taxa ${canal.nome}` : 'Taxa do canal', valor: taxa, cls: 'p-taxa' },
    { nome: `Imposto (${imposto}%)`, valor: impostoR, cls: 'p-imposto' },
    { nome: 'Lucro', valor: Math.max(0, lucro), cls: 'p-lucro' },
  ].filter((x) => x.valor > 0.004)

  const linhas: [string, number, string?][] = [
    ['Filamento', c.material, `${param.materiais.reduce((s, m) => s + (m.gramas || 0), 0)} g`],
    ['Energia', c.energia, `${kwh.toFixed(2).replace('.', ',')} kWh × ${R$(cfg.kwhPreco)}`],
    ['Desgaste da impressora', c.maquina, `${String(param.horas).replace('.', ',')} h × ${R$(custoHora)}/h`],
    [`Perdas / falhas (${cfg.taxaFalhaPct}%)`, c.falha],
    ['Mão de obra', c.trabalho, param.minutosTrabalho ? `${param.minutosTrabalho} min × ${R$(cfg.valorHoraTrabalho)}/h` : undefined],
    ['Embalagem e insumos', c.insumos],
    ['Outros extras', c.extras],
  ]

  return (
    <div className="calculadora">
      <div>
        <h4>Quanto custa fazer (1 unidade)</h4>
        <dl className="cascata">
          {linhas.map(([nome, valor, det]) => (
            <div key={nome}>
              <dt>{nome}{det && <small className="bloco mudo">{det}</small>}</dt>
              <dd>{R$(valor)}</dd>
            </div>
          ))}
          <div className="total"><dt>Custo total</dt><dd>{R$(c.total)}</dd></div>
        </dl>
      </div>
      <div>
        <h4>Preço sugerido</h4>
        <label className="campo">
          <span>Lucro desejado: {margem}% do preço{imposto ? ` · imposto ${imposto}% incluso` : ''}</span>
          <input type="range" min={0} max={80} value={margem} onChange={(e) => setMargem(Number(e.target.value))} />
        </label>
        <table className="tabela compacta">
          <thead><tr><th>Vendendo em</th><th className="n">Preço</th><th /></tr></thead>
          <tbody>
            {[{ id: '', nome: 'Sem taxa (Pix, dinheiro)', taxaPct: 0, taxaFixa: 0 }, ...db.canais.filter((k) => k.taxaPct || k.taxaFixa)].map((k) => {
              const s = precoSugerido(c.total, margem, k, imposto)
              return (
                <tr key={k.id || 'sem'}>
                  <td>{k.nome}</td>
                  <td className="n">{R$(s)}</td>
                  <td><button className="btn mini" disabled={!Number.isFinite(s)} onClick={() => { setPreco(Math.ceil(s * 10) / 10); setCanalId(k.id) }}>Usar</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="form-grade duas">
          <Campo label="Preço de venda (R$)"><Num value={preco} onChange={setPreco} /></Campo>
          <Campo label="Simular canal">
            <select value={canalId} onChange={(e) => setCanalId(e.target.value)}>
              <option value="">Sem taxa</option>
              {db.canais.map((k) => <option key={k.id} value={k.id}>{k.nome}</option>)}
            </select>
          </Campo>
        </div>
        {preco > 0 && (
          <div className="pra-onde">
            <span className="mudo">Para onde vai o preço de {R$(preco)}:</span>
            <div className="pra-onde-barra" role="img" aria-label="Divisão do preço">
              {partes.map((x) => <span key={x.nome} className={x.cls} style={{ width: `${(x.valor / preco) * 100}%` }} />)}
            </div>
            <ul>
              {partes.map((x) => (
                <li key={x.nome}><i className={x.cls} /> {x.nome}<b>{R$(x.valor)} <small className="mudo">{pct(x.valor / preco)}</small></b></li>
              ))}
            </ul>
            <p className={'nota ' + (lucro < 0 ? 'ruim' : 'bom')}>
              {lucro < 0 ? `Prejuízo de ${R$(-lucro)} por unidade. Aumente o preço.` : `Você ganha ${R$(lucro)} por unidade (${pct(lucro / preco)} do preço).`}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
