import { useRef, useState } from 'react'
import { apagarFotoCliente, enviarFotoCliente } from './api'
import { Icone } from './componentes'

const MAX_FOTOS = 4
export type FotoCliente = { chave: number; previa: string; id?: string; erro?: string }

export function useFotos() {
  const [fotos, setFotos] = useState<FotoCliente[]>([])
  const juntar = (lista: File[]) => {
    for (const arq of lista.slice(0, MAX_FOTOS - fotos.length)) {
      const nova: FotoCliente = { chave: Math.random(), previa: URL.createObjectURL(arq) }
      setFotos((x) => [...x, nova])
      const mudar = (c: Partial<FotoCliente>) => setFotos((x) => x.map((y) => (y.chave === nova.chave ? { ...y, ...c } : y)))
      enviarFotoCliente(arq).then((id) => mudar({ id }), (e: Error) => mudar({ erro: e.message }))
    }
  }
  const tirar = (x: FotoCliente) => {
    URL.revokeObjectURL(x.previa)
    if (x.id) apagarFotoCliente(x.id)
    setFotos((xs) => xs.filter((y) => y.chave !== x.chave))
  }
  return { fotos, juntar, tirar, enviando: fotos.some((x) => !x.id && !x.erro), ids: fotos.flatMap((x) => (x.id ? [x.id] : [])) }
}

export function Fotos({ id, rotulo, dica, opcional, estado: { fotos, juntar, tirar }, erro }: { id: string; rotulo: string; dica?: string; opcional?: boolean; estado: ReturnType<typeof useFotos>; erro?: string }) {
  const arq = useRef<HTMLInputElement>(null)
  const falhou = fotos.find((x) => x.erro)
  return (
    <div className="campo">
      <span>{rotulo} {opcional && <small>opcional</small>}</span>
      {dica && <small className="dica">{dica}</small>}
      {fotos.length > 0 && (
        <ul className="fotos">
          {fotos.map((x, i) => (
            <li key={x.chave} className={x.erro ? 'falhou' : x.id ? '' : 'subindo'}>
              <img src={x.previa} alt={`${rotulo}, ${i + 1}`} />
              <button type="button" onClick={() => tirar(x)} aria-label={`Tirar foto ${i + 1}`}>{Icone.fechar}</button>
            </li>
          ))}
        </ul>
      )}
      {fotos.length < MAX_FOTOS && <button type="button" id={id} className="soltar" onClick={() => arq.current?.click()}>{Icone.foto}{fotos.length ? 'Adicionar outra foto' : 'Escolher foto'}</button>}
      <input ref={arq} type="file" accept="image/*" multiple hidden aria-label={rotulo} onChange={(e) => { juntar([...(e.target.files ?? [])]); e.target.value = '' }} />
      {falhou && <p className="erro" role="alert">{falhou.erro}</p>}
      {erro && <p className="erro">{erro}</p>}
    </div>
  )
}
