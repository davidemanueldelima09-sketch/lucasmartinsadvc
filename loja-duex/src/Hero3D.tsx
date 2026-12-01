import { useEffect, useRef, useState } from 'react'
import { LOGO } from './logos'

/** palco 3D do hero: carrega o three.js só depois da página aparecer */
export default function Hero3D() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'sem3d'>('carregando')

  useEffect(() => {
    let parar: (() => void) | undefined
    let cancelado = false
    const temWebGL = (() => {
      try {
        const c = document.createElement('canvas')
        return !!(c.getContext('webgl2') || c.getContext('webgl'))
      } catch {
        return false
      }
    })()
    if (!temWebGL) { setEstado('sem3d'); return }
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches
    // espera a abertura terminar para não disputar o processador com a animação da logo
    const esperarIntro = new Promise<void>((ok) => {
      if (!(window as { __duexIntro?: boolean }).__duexIntro || !document.querySelector('.intro')) return ok()
      window.addEventListener('duex:intro-fim', () => ok(), { once: true })
      setTimeout(ok, 4000)
    })
    esperarIntro.then(() => import('./cena3d'))
      .then(({ iniciarCena }) => {
        if (cancelado || !canvas.current) return
        parar = iniciarCena(canvas.current, { reduzido })
        setEstado('ok')
      })
      .catch(() => setEstado('sem3d'))
    return () => { cancelado = true; parar?.() }
  }, [])

  return (
    <div className={'palco-3d ' + estado}>
      {estado !== 'sem3d' && <canvas ref={canvas} aria-label="Animação: impressora 3D imprimindo um vaso camada por camada" role="img" />}
      {estado === 'sem3d' && <img src={LOGO} alt="Duex 3D Store" className="palco-fallback" />}
      {estado === 'ok' && <span className="palco-dica" aria-hidden>↔ arraste para girar</span>}
    </div>
  )
}
