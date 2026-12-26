import { useEffect, useRef, type CSSProperties } from 'react'

export type Letra = 'cursiva' | 'larga'
const CAMADAS = 15

/** O nome digitado vira uma placa em 3D: camadas empilhadas, como na impressão. Acompanha o dedo ou o mouse. */
export default function Nome3D({ texto, cor, letra, argola }: { texto: string; cor: string; letra: Letra; argola?: boolean }) {
  const palco = useRef<HTMLDivElement>(null)
  const peca = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = palco.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      peca.current?.style.setProperty('transform', `rotateX(${(14 - y * 34).toFixed(1)}deg) rotateY(${(x * 64).toFixed(1)}deg)`)
    }
    const soltar = () => peca.current?.style.removeProperty('transform')
    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerleave', soltar)
    return () => { el.removeEventListener('pointermove', mover); el.removeEventListener('pointerleave', soltar) }
  }, [])

  const t = texto.trim() || 'Seu nome'
  // tamanho da letra acompanha o comprimento do texto para sempre caber no palco
  const fator = letra === 'cursiva' ? 150 : 104
  const estilo = { '--cor': cor, fontSize: `min(30cqw, 58cqh, ${(fator / (Math.max(t.length, 3) + (argola ? 1.5 : 0))).toFixed(1)}cqw)` } as CSSProperties
  return (
    <div className={'palco' + (cor === '#1b1b1d' ? ' claro' : '')} ref={palco} role="img" aria-label={`Prévia em 3D do texto ${t}`}>
      <div className={'nome3d ' + letra} ref={peca} style={estilo} aria-hidden>
        {Array.from({ length: CAMADAS }, (_, i) => (
          <span key={i} className={i === 0 ? 'frente' : ''} style={{ transform: `translateZ(${-i * 1.7}px)` }}>{argola && <i className="argola" />}{t}</span>
        ))}
      </div>
    </div>
  )
}
