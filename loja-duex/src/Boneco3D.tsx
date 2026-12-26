import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Boneco } from './boneco'

type Cena = { montar: (b: Boneco, nome: string) => void; fim: () => void }

const plastico = (cor: string, brilho = 0.42) => new THREE.MeshStandardMaterial({ color: cor, roughness: brilho })

function malha(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  o.scale.set(sx, sy, sz)
  o.castShadow = o.receiveShadow = true
  return o
}

/** miniatura cabeçuda: base com nome, corpo, cabeça, cabelo e acessórios */
function criarBoneco(b: Boneco, nome: string) {
  const g = new THREE.Group()
  const pele = plastico(b.pele), cabelo = plastico(b.corCabelo, 0.55), roupa = plastico(b.roupa), calca = plastico(b.calca), preto = plastico('#0c0c0d', 0.18), branco = plastico('#f4f2ec')
  const esfera = new THREE.SphereGeometry(1, 40, 28)
  const cx = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 6, r)
  const add = (...a: Parameters<typeof malha>) => { const o = malha(...a); g.add(o); return o }

  // base
  add(new THREE.CylinderGeometry(1.42, 1.5, 0.24, 64), preto, 0, 0.12, 0)
  if (nome) {
    const c = document.createElement('canvas')
    c.width = 1024; c.height = 256
    const x = c.getContext('2d')!
    x.fillStyle = '#eeb02b'; x.fillRect(0, 0, 1024, 256)
    x.fillStyle = '#171003'; x.textAlign = 'center'; x.textBaseline = 'middle'
    let t = 200
    do { x.font = `${t}px Pacifico, cursive`; t -= 6 } while (x.measureText(nome).width > 900 && t > 40)
    x.fillText(nome, 512, 124)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
    const frente = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), lado = plastico('#eeb02b')
    const placa = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.12), [lado, lado, lado, lado, frente, lado])
    placa.position.set(0, 0.36, 1.42); placa.rotation.x = -0.16; placa.castShadow = true
    g.add(placa)
  }
  // pernas e tênis
  const vestido = b.traje === 'vestido'
  for (const s of [-1, 1]) {
    add(cx(0.4, 0.78, 0.42, 0.14), vestido ? pele : calca, s * 0.27, 0.72, 0)
    add(cx(0.44, 0.27, 0.68, 0.12), branco, s * 0.29, 0.38, 0.1)
  }
  // corpo
  if (vestido) add(new THREE.CylinderGeometry(0.4, 0.82, 1.25, 40), roupa, 0, 1.45, 0)
  else add(cx(1.06, 1.02, 0.66, 0.24), roupa, 0, 1.52, 0)
  for (const s of [-1, 1]) {
    const manga = add(new THREE.CapsuleGeometry(0.18, 0.26, 8, 20), roupa, s * 0.62, 1.72, 0.02); manga.rotation.z = s * 0.38
    const braco = add(new THREE.CapsuleGeometry(0.135, 0.4, 8, 20), pele, s * 0.77, 1.34, 0.08); braco.rotation.z = s * 0.2
    add(esfera, pele, s * 0.82, 1.05, 0.12, 0.17)
  }
  // cabeça
  add(cx(2.1, 1.72, 1.72, 0.62), pele, 0, 2.9, 0)
  for (const s of [-1, 1]) {
    add(esfera, pele, s * 1.06, 2.82, 0, 0.17, 0.24, 0.16)
    add(esfera, preto, s * 0.48, 2.8, 0.8, 0.22, 0.24, 0.12)
    add(esfera, new THREE.MeshBasicMaterial({ color: '#fff' }), s * 0.48 + 0.07, 2.89, 0.915, 0.045)
    const sob = add(cx(0.4, 0.07, 0.08, 0.03), cabelo, s * 0.48, 3.15, 0.86); sob.rotation.z = -s * 0.12
  }
  add(esfera, pele, 0, 2.66, 0.88, 0.075)
  const boca = add(new THREE.TorusGeometry(0.15, 0.025, 10, 24, Math.PI), plastico('#7a2f2a'), 0, 2.5, 0.855); boca.rotation.z = Math.PI
  if (b.barba) {
    add(cx(1.9, 0.6, 0.6, 0.24), cabelo, 0, 2.09, 0.56)
    for (const s of [-1, 1]) add(cx(0.24, 1.1, 0.62, 0.11), cabelo, s * 0.96, 2.5, 0.3)
  }
  if (b.oculos) {
    for (const s of [-1, 1]) {
      add(new THREE.TorusGeometry(0.32, 0.04, 12, 40), preto, s * 0.46, 2.8, 0.97)
      add(cx(0.05, 0.06, 0.95, 0.02), preto, s * 1.05, 2.84, 0.5)
      add(cx(0.3, 0.05, 0.05, 0.02), preto, s * 0.91, 2.84, 0.96)
    }
    add(cx(0.24, 0.05, 0.05, 0.02), preto, 0, 2.84, 0.98)
  }
  // cabelo
  const c = b.cabelo
  if (c !== 'careca') {
    if (c === 'cacheado') {
      const cacho = new THREE.SphereGeometry(1, 18, 14)
      for (let i = 0; i < 90; i++) {
        const y = 1 - (i / 89) * 1.15, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996
        const px = Math.cos(a) * r, pz = Math.sin(a) * r
        if (pz > 0.35 && y < 0.55) continue
        add(cacho, cabelo, px * 1.12, 3.0 + y * 0.92, pz * 0.95 - 0.04, 0.27)
      }
    } else {
      add(cx(2.24, 0.72, 1.86, 0.34), cabelo, 0, 3.62, -0.03)
      add(cx(2.22, c === 'curto' ? 1.15 : 1.5, 0.62, 0.28), cabelo, 0, c === 'curto' ? 3.2 : 3.02, -0.66)
      // franja em mechas
      for (let i = 0; i < 5; i++) { const m = add(cx(0.56, 0.5, 0.34, 0.16), cabelo, -0.84 + i * 0.42, 3.42 + (i % 2) * 0.07, 0.8); m.rotation.z = 0.32 }
      for (const s of [-1, 1]) add(cx(0.24, c === 'curto' ? 0.62 : 0.95, 0.8, 0.11), cabelo, s * 1.03, c === 'curto' ? 3.24 : 3.1, -0.2)
      if (c === 'longo') {
        add(cx(2.2, 2.05, 0.5, 0.24), cabelo, 0, 2.35, -0.74)
        for (const s of [-1, 1]) add(cx(0.36, 1.75, 0.6, 0.17), cabelo, s * 1.04, 2.45, -0.3)
      }
      if (c === 'coque') add(esfera, cabelo, 0, 4.2, -0.3, 0.46)
    }
  }
  return g
}

function criarCena(el: HTMLDivElement): Cena {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  r.setPixelRatio(Math.min(devicePixelRatio, 2))
  r.shadowMap.enabled = true
  r.toneMapping = THREE.ACESFilmicToneMapping
  r.toneMappingExposure = 1.15
  el.appendChild(r.domElement)
  const cena = new THREE.Scene()
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60)
  cena.add(new THREE.HemisphereLight('#fff6e4', '#4a4238', 2))
  const sol = new THREE.DirectionalLight('#fff', 3)
  sol.position.set(3.5, 7, 6); sol.castShadow = true
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.normalBias = 0.04; sol.shadow.radius = 4
  Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3 })
  const contra = new THREE.DirectionalLight('#ffcf66', 2.4)
  contra.position.set(-5, 4, -5)
  cena.add(sol, contra)

  let boneco: THREE.Group | null = null
  let giro = -0.42, alvo = giro, arrastando = false, ultimo = 0, quadro = 0, visivel = true, mexeu = false
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
  const inicio = performance.now()
  const desenhar = () => {
    quadro = 0
    // apresenta girando devagar até a pessoa tocar
    if (!mexeu && !calmo) alvo = -0.1 - Math.cos((performance.now() - inicio) / 1500) * 0.42
    giro += (alvo - giro) * 0.16
    if (boneco) boneco.rotation.y = giro
    r.render(cena, cam)
    if (visivel && ((!mexeu && !calmo) || arrastando || Math.abs(alvo - giro) > 0.002)) pedir()
  }
  const pedir = () => { if (!quadro) quadro = requestAnimationFrame(desenhar) }

  const ro = new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight
    if (!w || !h) return
    r.setSize(w, h)
    cam.aspect = w / h
    const d = Math.max(5.2 / (2 * Math.tan(THREE.MathUtils.degToRad(14))), 3.6 / (2 * Math.tan(THREE.MathUtils.degToRad(14)) * cam.aspect))
    cam.position.set(0, 3.1, d); cam.lookAt(0, 2.12, 0); cam.updateProjectionMatrix()
    pedir()
  })
  ro.observe(el)
  const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) pedir() })
  io.observe(el)

  const cv = r.domElement
  const pega = (e: PointerEvent) => { arrastando = mexeu = true; ultimo = e.clientX; cv.setPointerCapture(e.pointerId); pedir() }
  const move = (e: PointerEvent) => { if (arrastando) { alvo += (e.clientX - ultimo) * 0.012; ultimo = e.clientX; pedir() } }
  const solta = () => { arrastando = false }
  cv.addEventListener('pointerdown', pega); cv.addEventListener('pointermove', move)
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta)

  const limpar = () => boneco?.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose() }
  })
  return {
    montar(b, nome) {
      if (boneco) { limpar(); cena.remove(boneco) }
      boneco = criarBoneco(b, nome)
      boneco.rotation.y = giro
      cena.add(boneco)
      pedir()
    },
    fim() { cancelAnimationFrame(quadro); quadro = -1; ro.disconnect(); io.disconnect(); limpar(); r.dispose(); cv.remove() },
  }
}

export default function Boneco3D({ boneco, nome, aoFalhar }: { boneco: Boneco; nome: string; aoFalhar: () => void }) {
  const el = useRef<HTMLDivElement>(null)
  const cena = useRef<Cena | null>(null)
  const atual = useRef({ boneco, nome })
  atual.current = { boneco, nome }
  useEffect(() => {
    try { cena.current = criarCena(el.current!) } catch { aoFalhar(); return }
    cena.current.montar(atual.current.boneco, atual.current.nome)
    // redesenha a plaquinha quando a letra cursiva terminar de carregar
    document.fonts?.load('40px Pacifico').then(() => cena.current?.montar(atual.current.boneco, atual.current.nome)).catch(() => {})
    return () => { cena.current?.fim(); cena.current = null }
  }, []) // eslint-disable-line
  useEffect(() => { cena.current?.montar(boneco, nome) }, [boneco, nome])
  return <div className="boneco" ref={el} role="img" aria-label="Prévia da miniatura em 3D. Arraste para girar." />
}
