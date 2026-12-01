import { useRef, useState } from 'react'
import { useDB } from './store'
import { lerArquivoFatiador } from './fatiador'
import { pesoTotal, type ParamCusto } from './calc'
import { Campo, Num, R$ } from './ui'

/** campos de produção de uma peça: filamentos (multicor), impressora, tempo, acabamento e extras */
export default function CamposPeca({ valor, onChange, compacto }: { valor: ParamCusto; onChange: (c: Partial<ParamCusto>) => void; compacto?: boolean }) {
  const { db } = useDB()
  const mats = valor.materiais
  const setIns = (idx: number, c: Partial<ParamCusto['insumos'][number]>) => onChange({ insumos: valor.insumos.map((m, i) => (i === idx ? { ...m, ...c } : m)) })
  const setMat = (idx: number, c: Partial<ParamCusto['materiais'][number]>) => onChange({ materiais: mats.map((m, i) => (i === idx ? { ...m, ...c } : m)) })
  const arq = useRef<HTMLInputElement>(null)
  const [msgArq, setMsgArq] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  const lerArquivo = async (f: File) => {
    setMsgArq(null)
    try {
      const r = await lerArquivoFatiador(f)
      // tenta casar cada filamento do arquivo com um cadastrado (mesma linha, ou mesmo tipo)
      const usados = new Set<string>()
      const novos = r.gramas.map((g, i) => {
        let id: string | undefined = mats[i]?.filamentoId
        if (!id && r.tipos[i]) {
          const t = r.tipos[i].toUpperCase()
          id = db.filamentos.find((x) => !usados.has(x.id) && x.material.toUpperCase().replace(/\s+/g, '').startsWith(t))?.id
        }
        id = id || db.filamentos[0]?.id || ''
        usados.add(id)
        return { filamentoId: id, gramas: Math.round(g * 10) / 10 }
      })
      onChange({ ...(novos.length ? { materiais: novos } : {}), ...(r.horas ? { horas: Math.round(r.horas * 100) / 100 } : {}) })
      const h = Math.floor(r.horas), m = Math.round((r.horas - h) * 60)
      setMsgArq({
        tipo: 'ok',
        texto: `Lido (${r.origem}): ${r.gramas.map((g) => g.toFixed(1).replace('.', ',') + ' g').join(' + ') || 'sem peso'}${r.horas ? ` · ${h}h${String(m).padStart(2, '0')}` : ''}${r.tipos.length ? ` · ${r.tipos.join(', ')}` : ''}. Confira as cores/filamentos abaixo.`,
      })
    } catch (e) {
      setMsgArq({ tipo: 'erro', texto: (e as Error).message })
    }
    if (arq.current) arq.current.value = ''
  }

  return (
    <div className={'campos-peca' + (compacto ? ' compacto' : '')}>
      <div className="ler-arquivo">
        <button type="button" className="btn" onClick={() => arq.current?.click()}>📄 Preencher pelo arquivo do fatiador</button>
        <small className="mudo">G-code ou 3MF fatiado (Bambu Studio, Orca, Prusa, Cura): peso e tempo são preenchidos sozinhos.</small>
        <input ref={arq} type="file" hidden accept=".gcode,.gco,.g,.3mf,.bgcode,.txt" onChange={(e) => e.target.files?.[0] && lerArquivo(e.target.files[0])} />
      </div>
      {msgArq && <p className={'msg ' + msgArq.tipo}>{msgArq.texto}</p>}
      <div className="materiais">
        <div className="materiais-cab">
          <span>Filamento{mats.length > 1 ? 's' : ''} {mats.length > 1 && <small className="mudo">· peça multicor, {pesoTotal(mats)} g no total</small>}</span>
        </div>
        {mats.length === 0 && <p className="mudo nota">Nenhum filamento. Adicione pelo menos um para calcular o material.</p>}
        {mats.map((m, idx) => (
          <div className="material" key={idx}>
            <select value={m.filamentoId} onChange={(e) => setMat(idx, { filamentoId: e.target.value })} aria-label="Filamento">
              <option value="">— escolha —</option>
              {db.filamentos.map((f) => <option key={f.id} value={f.id}>{f.material} {f.cor} ({R$(f.precoKg)}/kg)</option>)}
            </select>
            <label className="com-sufixo"><Num value={m.gramas} onChange={(n) => setMat(idx, { gramas: n })} /><span>g</span></label>
            <button type="button" className="btn-icone" aria-label="Remover filamento" onClick={() => onChange({ materiais: mats.filter((_, i) => i !== idx) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn mini" onClick={() => onChange({ materiais: [...mats, { filamentoId: db.filamentos[0]?.id ?? '', gramas: 0 }] })}>
          + {mats.length ? 'Outra cor / material' : 'Filamento'}
        </button>
        {!db.filamentos.length && <small className="mudo bloco">Cadastre seus filamentos na tela Filamentos.</small>}
      </div>
      <div className="materiais">
        <div className="materiais-cab"><span>Embalagem e insumos <small className="mudo">(caixa, saquinho, ímã, argola, tinta…)</small></span></div>
        {(valor.insumos || []).map((u, idx) => {
          const ins = db.insumos.find((x) => x.id === u.insumoId)
          return (
            <div className="material" key={idx}>
              <select value={u.insumoId} onChange={(e) => setIns(idx, { insumoId: e.target.value })} aria-label="Insumo">
                <option value="">— escolha —</option>
                {db.insumos.map((x) => <option key={x.id} value={x.id}>{x.nome} ({R$(x.precoUnit)}/{x.unidade})</option>)}
              </select>
              <label className="com-sufixo"><Num value={u.qtd} onChange={(n) => setIns(idx, { qtd: n })} /><span>{ins?.unidade ?? 'un'}</span></label>
              <button type="button" className="btn-icone" aria-label="Remover insumo" onClick={() => onChange({ insumos: valor.insumos.filter((_, i) => i !== idx) })}>✕</button>
            </div>
          )
        })}
        {db.insumos.length ? (
          <button type="button" className="btn mini" onClick={() => onChange({ insumos: [...(valor.insumos || []), { insumoId: db.insumos[0].id, qtd: 1 }] })}>+ Insumo</button>
        ) : (
          <small className="mudo bloco">Cadastre embalagens e insumos em Estoque → Insumos para usar aqui.</small>
        )}
      </div>
      <div className="form-grade">
        {db.impressoras.length > 0 && (
          <Campo label="Impressora usada">
            <select value={valor.impressoraId} onChange={(e) => onChange({ impressoraId: e.target.value })}>
              <option value="">Padrão (Ajustes)</option>
              {db.impressoras.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
          </Campo>
        )}
        <Campo label="Tempo de impressão (h)" dica={compacto ? undefined : 'Ex.: 2h30 = 2,5'}><Num value={valor.horas} onChange={(n) => onChange({ horas: n })} /></Campo>
        <Campo label="Acabamento (min)" dica={compacto ? undefined : 'Tirar suporte, lixar, pintar, montar'}><Num value={valor.minutosTrabalho} onChange={(n) => onChange({ minutosTrabalho: n })} /></Campo>
        <Campo label="Outros extras (R$/un.)" dica={compacto ? undefined : 'Custos avulsos sem estoque'}><Num value={valor.extras} onChange={(n) => onChange({ extras: n })} /></Campo>
      </div>
    </div>
  )
}
