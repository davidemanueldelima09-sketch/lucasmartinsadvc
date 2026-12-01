import { useState } from 'react'
import { useDB, uid } from '../store'
import { SITE_PRODUTO_VAZIO, type ParamCusto } from '../calc'
import CamposPeca from '../CamposPeca'
import PainelCalculo from '../PainelCalculo'
import { Cabecalho, Campo, Num, R$ } from '../ui'
import Ajuda from '../Ajuda'

export default function Calculadora() {
  const { db, update } = useDB()
  const vazio = (): ParamCusto => ({
    materiais: db.filamentos[0] ? [{ filamentoId: db.filamentos[0].id, gramas: 0 }] : [],
    impressoraId: db.impressoras[0]?.id ?? '', horas: 0, minutosTrabalho: 0, insumos: [], extras: 0,
  })
  const [p, setP] = useState<ParamCusto>(vazio)
  const [preco, setPreco] = useState(0)
  const [nome, setNome] = useState('')
  const [salvo, setSalvo] = useState('')

  const salvarProduto = () => {
    update((d) => ({ ...d, produtos: [...d.produtos, { id: uid(), nome: nome.trim(), categoria: '', ...p, preco, site: { ...SITE_PRODUTO_VAZIO } }] }))
    setSalvo(nome.trim())
    setNome('')
  }

  return (
    <>
      <Cabecalho titulo="Calculadora" sub="Quanto custa fazer uma peça e por quanto vender. Bom para orçamentos rápidos.">
        <button className="btn" onClick={() => { setP(vazio()); setPreco(0); setSalvo('') }}>Limpar</button>
      </Cabecalho>
      <Ajuda pagina="calculadora" />
      <section className="cartao">
        <h3>Dados da peça <small className="mudo">(veja no fatiador: peso e tempo)</small></h3>
        <CamposPeca valor={p} onChange={(c) => setP((x) => ({ ...x, ...c }))} />
        <PainelCalculo param={p} preco={preco} setPreco={setPreco} />
        <hr />
        <div className="salvar-produto">
          <Campo label="Gostou? Salve como produto do catálogo">
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do produto" />
          </Campo>
          <button className="btn primario" disabled={!nome.trim()} onClick={salvarProduto}>Salvar produto</button>
        </div>
        {salvo && <p className="msg ok">"{salvo}" salvo em <a href="#produtos">Produtos</a>.</p>}
      </section>
      <CalcEnergia />
      <p className="nota">Os valores de energia, desgaste, perdas, mão de obra e imposto vêm de <a href="#config">Ajustes</a>.</p>
    </>
  )
}

function CalcEnergia() {
  const { db } = useDB()
  const cfg = db.config
  const [impId, setImpId] = useState(db.impressoras[0]?.id ?? '')
  const imp = db.impressoras.find((i) => i.id === impId)
  const [watts, setWatts] = useState(imp?.watts ?? cfg.impressoraWatts)
  const [tarifa, setTarifa] = useState(cfg.kwhPreco)
  const [horasDia, setHorasDia] = useState(8)
  const [dias, setDias] = useState(22)
  const porHora = (watts / 1000) * tarifa
  const kwhMes = (watts / 1000) * horasDia * dias

  return (
    <section className="cartao">
      <h3>Calculadora de energia</h3>
      <p className="nota">Quanto a impressora gasta de luz por hora, por dia e por mês.</p>
      <div className="form-grade">
        {db.impressoras.length > 0 && (
          <Campo label="Impressora">
            <select value={impId} onChange={(e) => { setImpId(e.target.value); const i = db.impressoras.find((x) => x.id === e.target.value); if (i) setWatts(i.watts) }}>
              {db.impressoras.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
              <option value="">Outra</option>
            </select>
          </Campo>
        )}
        <Campo label="Consumo médio (W)" dica="Veja na etiqueta ou medidor de tomada"><Num value={watts} onChange={setWatts} /></Campo>
        <Campo label="Tarifa (R$/kWh)" dica="Total da conta ÷ kWh da conta"><Num value={tarifa} onChange={setTarifa} /></Campo>
        <Campo label="Horas imprimindo por dia"><Num value={horasDia} onChange={setHorasDia} /></Campo>
        <Campo label="Dias por mês"><Num value={dias} onChange={setDias} /></Campo>
      </div>
      <dl className="resumo-venda">
        <div><dt>Por hora</dt><dd>{R$(porHora)}</dd></div>
        <div><dt>Por dia</dt><dd>{R$(porHora * horasDia)}</dd></div>
        <div><dt>Por mês</dt><dd>{R$(porHora * horasDia * dias)}</dd></div>
        <div><dt>Consumo no mês</dt><dd>{kwhMes.toFixed(1).replace('.', ',')} kWh</dd></div>
      </dl>
    </section>
  )
}
