import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Foto, Icone, Preco } from './componentes'
import { linkProduto, type Produto } from './api'

/* posição inicial de cada produto (fração da tela), inclinação e tamanho: espalhados em volta do título */
const INICIO_PC: [number, number, number, number][] = [
  [-0.36, -0.17, -11, 0.86], [0.35, -0.21, 9, 0.8], [-0.31, 0.29, 7, 0.74],
  [0.32, 0.27, -8, 0.82], [-0.13, -0.42, 4, 0.56], [0.15, 0.43, -5, 0.58],
]
const INICIO_CEL: [number, number, number, number][] = [
  [-0.27, -0.33, -10, 0.6], [0.29, -0.36, 9, 0.56], [-0.29, 0.35, 8, 0.58],
  [0.28, 0.37, -7, 0.6], [0.02, -0.45, 3, 0.46], [0.0, 0.47, -4, 0.46],
]

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export default function HeroProdutos({ produtos, texto }: { produtos: Produto[]; texto: ReactNode }) {
  const secao = useRef<HTMLElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  const bloco = useRef<HTMLDivElement>(null)
  const final = useRef<HTMLDivElement>(null)
  const barra = useRef<HTMLDivElement>(null)
  const cartas = useRef<(HTMLAnchorElement | null)[]>([])
  const infos = useRef<(HTMLDivElement | null)[]>([])
  const [estatico] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [entrou, setEntrou] = useState(false)
  const itens = produtos.slice(0, 6)

  // entrada: espera a abertura terminar
  useEffect(() => {
    const ir = () => setEntrou(true)
    if ((window as { __duexIntro?: boolean }).__duexIntro && document.querySelector('.intro')) {
      window.addEventListener('duex:intro-fim', ir, { once: true })
      const t = setTimeout(ir, 3600)
      return () => { clearTimeout(t); window.removeEventListener('duex:intro-fim', ir) }
    }
    const t = setTimeout(ir, 60)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (estatico) return
    let raf = 0
    let ativo = true
    let mx = 0, my = 0, mxS = 0, myS = 0
    const inicio = performance.now()

    const quadro = (agora: number) => {
      raf = 0
      const s = secao.current, pal = palco.current
      if (!s || !pal) return
      const W = pal.clientWidth, H = pal.clientHeight
      const cel = W < 760
      const r = s.getBoundingClientRect()
      const total = Math.max(1, r.height - H)
      const p = lim(-r.top / total)
      const p1 = suave(lim(p / 0.5))
      const p2 = suave(lim((p - 0.52) / 0.48))
      const tempo = (agora - inicio) / 1000
      mxS += (mx - mxS) * 0.06
      myS += (my - myS) * 0.06

      // vitrine final: produtos em fila
      const cw = cel ? W * 0.62 : Math.min(300, W * 0.2)
      const gap = cel ? 16 : 24
      const n = itens.length
      const larg = n * cw + (n - 1) * gap
      const pad = cel ? 20 : 64
      const sobra = Math.max(0, larg - (W - 2 * pad))
      const desloc = sobra ? lerp(sobra / 2, -sobra / 2, p2) : 0
      const yFila = cel ? -H * 0.02 : H * 0.02
      const escFinal = cel ? 1 : lerp(1, 1.06, p2)
      const pos = cel ? INICIO_CEL : INICIO_PC

      cartas.current.forEach((el, i) => {
        if (!el) return
        el.style.setProperty('--cw', cw + 'px')
        const [fx, fy, rot, esc] = pos[i % pos.length]
        const flut = (1 - p1) * Math.sin(tempo * 1.1 + i * 1.7) * 10
        const prof = 0.4 + (i % 3) * 0.25
        const x0 = fx * W + mxS * 30 * prof
        const y0 = fy * H + myS * 24 * prof + flut
        const x1 = i * (cw + gap) - larg / 2 + cw / 2 + desloc
        const x = lerp(x0, x1, p1)
        const y = lerp(y0, yFila, p1)
        const rr = lerp(rot + Math.sin(tempo * 0.8 + i) * 1.5 * (1 - p1), 0, p1)
        const e = lerp(esc, escFinal, p1)
        // leve inclinação 3D enquanto voa
        const ry = Math.sin(p1 * Math.PI) * (i % 2 ? -14 : 14)
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateY(${ry.toFixed(1)}deg) rotate(${rr.toFixed(2)}deg) scale(${e.toFixed(3)})`
        el.style.zIndex = String(p1 > 0.5 ? 10 + i : 2 + (i % 3))
        const info = infos.current[i]
        if (info) info.style.opacity = String(lim((p1 - 0.7) / 0.3))
      })
      if (bloco.current) {
        bloco.current.style.opacity = String(lim(1 - p1 * 1.5))
        bloco.current.style.transform = `translateY(${(-p1 * 90).toFixed(1)}px) scale(${(1 - p1 * 0.08).toFixed(3)})`
        bloco.current.style.pointerEvents = p1 > 0.4 ? 'none' : ''
      }
      if (final.current) {
        const o = lim((p1 - 0.82) / 0.18)
        final.current.style.opacity = String(o)
        final.current.style.transform = `translateY(${((1 - o) * 24).toFixed(1)}px)`
        final.current.style.pointerEvents = o > 0.5 ? '' : 'none'
      }
      if (barra.current) barra.current.style.transform = `scaleX(${p.toFixed(3)})`
      // continua animando (flutuação) enquanto o hero está na tela
      if (ativo && r.bottom > 0 && r.top < innerHeight) raf = requestAnimationFrame(quadro)
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(quadro) }
    const mouse = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mx = e.clientX / innerWidth - 0.5
      my = e.clientY / innerHeight - 0.5
      pedir()
    }
    addEventListener('scroll', pedir, { passive: true })
    addEventListener('resize', pedir)
    addEventListener('pointermove', mouse, { passive: true })
    pedir()
    return () => {
      ativo = false
      cancelAnimationFrame(raf)
      removeEventListener('scroll', pedir)
      removeEventListener('resize', pedir)
      removeEventListener('pointermove', mouse)
    }
  }, [estatico, itens.length])

  const altura = itens.length <= 2 ? 200 : itens.length <= 4 ? 250 : 290

  return (
    <section ref={secao} className={'hp' + (estatico ? ' estatico' : '') + (entrou ? ' entrou' : '')} style={estatico ? undefined : { height: `${altura}svh` }}>
      <div ref={palco} className="hp-palco">
        <div className="hp-fundo" aria-hidden />
        <div ref={bloco} className="hp-texto">{texto}</div>
        <div className="hp-cartas">
          {itens.map((p, i) => (
            <a key={p.id} href={linkProduto(p)} className="hp-carta" ref={(el) => { cartas.current[i] = el }} style={{ ['--i' as string]: i }} aria-label={p.nome}>
              <div className="hp-carta-in">
                <div className="hp-foto"><Foto src={p.fotos[0]} alt={p.nome} prioridade={i < 3} /></div>
                <div className="hp-info" ref={(el) => { infos.current[i] = el }}>
                  <span className="hp-nome">{p.nome}</span>
                  <Preco p={p} />
                </div>
              </div>
            </a>
          ))}
        </div>
        <div ref={final} className="hp-final">
          <span className="sobretitulo">Em destaque</span>
          <a href="/#catalogo" className="btn btn-arco">Ver catálogo completo {Icone.seta}</a>
        </div>
        <div className="hp-progresso" aria-hidden><div ref={barra} /></div>
      </div>
    </section>
  )
}
