// Cena 3D do hero: o bico da impressora imprime um vaso torcido camada por camada, ao vivo.
// O filamento quente aparece em rosa choque e a logo da Duex fica gravada na mesa de impressão.
import * as THREE from 'three'
import { LOGO_MARCA } from './logos'

const ROSA = 0xff128c
const ALTURA = 2.5
const CAMADAS = 110
const SEG_R = 180 // pontos em volta
const SEG_A = 220 // fatias na altura

/** raio do vaso no ângulo θ e altura t (0 a 1): perfil curvo + 6 gomos torcidos + relevo das camadas */
function raio(t: number, th: number) {
  const perfil = 0.62 + 0.32 * Math.sin(Math.PI * (t * 0.95 + 0.12)) - 0.1 * t
  const gomos = 1 + 0.11 * Math.cos(6 * th + t * Math.PI * 1.6)
  const f = (t * CAMADAS) % 1
  const camada = 1 + 0.012 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2))
  return perfil * gomos * camada
}

function geometriaVaso() {
  const pos: number[] = []
  const idx: number[] = []
  for (let j = 0; j <= SEG_A; j++) {
    const t = j / SEG_A
    for (let i = 0; i <= SEG_R; i++) {
      const th = (i / SEG_R) * Math.PI * 2
      const r = raio(t, th)
      pos.push(Math.cos(th) * r, t * ALTURA, Math.sin(th) * r)
    }
  }
  const L = SEG_R + 1
  for (let j = 0; j < SEG_A; j++)
    for (let i = 0; i < SEG_R; i++) {
      const a = j * L + i, b = a + 1, c = a + L, d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // junta as normais da emenda (primeira e última coluna) para não aparecer uma linha no vaso
  const n = g.attributes.normal as THREE.BufferAttribute
  for (let j = 0; j <= SEG_A; j++) {
    const a = j * L, b = j * L + SEG_R
    const x = (n.getX(a) + n.getX(b)) / 2, y = (n.getY(a) + n.getY(b)) / 2, z = (n.getZ(a) + n.getZ(b)) / 2
    const k = Math.hypot(x, y, z) || 1
    n.setXYZ(a, x / k, y / k, z / k)
    n.setXYZ(b, x / k, y / k, z / k)
  }
  n.needsUpdate = true
  return g
}

/** faixa (fita) que acompanha o contorno na altura atual: é a camada sendo impressa */
function criarFita(largura: number) {
  const g = new THREE.BufferGeometry()
  const pos = new Float32Array((SEG_R + 1) * 2 * 3)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const idx: number[] = []
  for (let i = 0; i < SEG_R; i++) {
    const a = i * 2
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  g.setIndex(idx)
  const atualizar = (t: number, ate: number) => {
    // `ate` (0 a 1): quanto da volta já foi impresso nesta camada
    const y = t * ALTURA
    for (let i = 0; i <= SEG_R; i++) {
      const th = (i / SEG_R) * Math.PI * 2 * Math.max(ate, 0.001)
      const r = raio(t, th)
      const k = i * 6
      pos[k] = Math.cos(th) * (r - largura)
      pos[k + 1] = y
      pos[k + 2] = Math.sin(th) * (r - largura)
      pos[k + 3] = Math.cos(th) * (r + largura)
      pos[k + 4] = y + 0.004
      pos[k + 5] = Math.sin(th) * (r + largura)
    }
    g.attributes.position.needsUpdate = true
    g.computeBoundingSphere()
  }
  return { g, atualizar }
}

function texturaMesa(logo: HTMLImageElement | null) {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const x = c.getContext('2d')!
  x.fillStyle = '#0b0b0d'
  x.fillRect(0, 0, 1024, 1024)
  // grade fina, como numa mesa de impressão
  x.strokeStyle = 'rgba(255,255,255,0.05)'
  x.lineWidth = 2
  for (let i = 0; i <= 1024; i += 64) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.stroke()
    x.beginPath(); x.moveTo(0, i); x.lineTo(1024, i); x.stroke()
  }
  if (logo) {
    const w = 300, h = (logo.height / logo.width) * w
    x.globalAlpha = 0.55
    x.drawImage(logo, 512 - w / 2, 1024 - h - 70, w, h)
    x.globalAlpha = 1
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function texturaSombra() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  const gr = x.createRadialGradient(128, 128, 10, 128, 128, 128)
  gr.addColorStop(0, 'rgba(0,0,0,0.75)')
  gr.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = gr
  x.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

export function iniciarCena(canvas: HTMLCanvasElement, opcoes: { reduzido: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.localClippingEnabled = true
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const cena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)

  // luz de estúdio: chave branca, preenchimento suave e contraluz rosa
  cena.add(new THREE.HemisphereLight(0xffffff, 0x111111, 0.9))
  const chave = new THREE.DirectionalLight(0xffffff, 2.4)
  chave.position.set(4, 7, 6)
  cena.add(chave)
  const preench = new THREE.DirectionalLight(0xffffff, 0.5)
  preench.position.set(-6, 3, 2)
  cena.add(preench)
  const contraluz = new THREE.PointLight(ROSA, 18, 9, 1.8)
  contraluz.position.set(-1.6, 3.2, -2.4)
  cena.add(contraluz)

  const mundo = new THREE.Group()
  cena.add(mundo)

  // mesa de impressão redonda (gira junto com a peça)
  const matMesa = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.4, map: texturaMesa(null) })
  const matBorda = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.45, metalness: 0.7 })
  const mesa = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.12, 96), [matBorda, matMesa, matBorda])
  mesa.position.y = -0.06
  mundo.add(mesa)
  const aro = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: ROSA, toneMapped: false, transparent: true, opacity: 0.7 }))
  aro.rotation.x = Math.PI / 2
  aro.position.y = 0.002
  mundo.add(aro)
  const logo = new Image()
  logo.src = LOGO_MARCA
  logo.onload = () => {
    matMesa.map?.dispose()
    matMesa.map = texturaMesa(logo)
    matMesa.needsUpdate = true
  }
  // sombra de contato
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: texturaSombra(), transparent: true, depthWrite: false }))
  sombra.rotation.x = -Math.PI / 2
  sombra.position.y = 0.002
  mundo.add(sombra)

  // a peça
  const corte = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)
  const matVaso = new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.38, metalness: 0.02, side: THREE.DoubleSide, clippingPlanes: [corte], transparent: true })
  const vaso = new THREE.Mesh(geometriaVaso(), matVaso)
  mundo.add(vaso)

  // camada em impressão (rosa, com brilho)
  const fita = criarFita(0.012)
  const matFita = new THREE.MeshBasicMaterial({ color: ROSA, side: THREE.DoubleSide, toneMapped: false })
  const meshFita = new THREE.Mesh(fita.g, matFita)
  mundo.add(meshFita)
  const brilhoFita = criarFita(0.05)
  const meshBrilho = new THREE.Mesh(brilhoFita.g, new THREE.MeshBasicMaterial({ color: ROSA, transparent: true, opacity: 0.25, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
  mundo.add(meshBrilho)

  // cabeça de impressão
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.35, metalness: 0.85 })
  const prata = new THREE.MeshStandardMaterial({ color: 0xd8d8dc, roughness: 0.22, metalness: 1 })
  const cabeca = new THREE.Group()
  const bloco = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.5), metal)
  bloco.position.y = 0.78
  const aletas = new THREE.Group()
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.42), metal)
    a.position.y = 1.04 + i * 0.05
    aletas.add(a)
  }
  const faixaRosa = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.01), new THREE.MeshBasicMaterial({ color: ROSA, toneMapped: false }))
  faixaRosa.position.set(0, 0.82, 0.256)
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.25, 24), prata)
  pescoco.position.y = 0.45
  const bico = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 32), prata)
  bico.rotation.x = Math.PI
  bico.position.y = 0.2
  const ponta = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 16), new THREE.MeshBasicMaterial({ color: ROSA, toneMapped: false }))
  ponta.position.y = 0.075
  const luzPonta = new THREE.PointLight(ROSA, 3, 1.4, 2)
  luzPonta.position.y = 0.05
  cabeca.add(bloco, aletas, faixaRosa, pescoco, bico, ponta, luzPonta)
  mundo.add(cabeca)

  // ---------- animação ----------
  const DURACAO = 14 // segundos imprimindo
  const PAUSA = 3.5 // peça pronta girando
  let tempo = opcoes.reduzido ? DURACAO : 0
  let ultimo = performance.now()
  let rodando = false
  let raf = 0
  let giro = 0.6, velGiro = 0, arrastando = false, xAnt = 0

  function quadro(dt: number) {
    tempo += dt
    const ciclo = DURACAO + PAUSA + 0.8
    if (!opcoes.reduzido && tempo > ciclo) tempo = 0
    const prog = Math.min(1, tempo / DURACAO)
    const t = prog
    // camada atual e quanto da volta já foi feito
    const camadaF = t * CAMADAS
    const camada = Math.floor(camadaF)
    const ate = camadaF - camada
    const tCamada = Math.min(1, (camada + 1) / CAMADAS)
    corte.constant = (camada / CAMADAS) * ALTURA + 0.0005
    if (prog >= 1) corte.constant = ALTURA + 1
    const imprimindo = prog < 1
    meshFita.visible = meshBrilho.visible = imprimindo
    if (imprimindo) {
      fita.atualizar(tCamada, ate)
      brilhoFita.atualizar(tCamada, ate)
    }
    // some e reaparece entre um ciclo e outro
    const fim = tempo - DURACAO - PAUSA
    matVaso.opacity = fim > 0 ? Math.max(0, 1 - fim / 0.8) : 1
    // cabeça: segue o contorno enquanto imprime; depois sobe e fica parada de lado
    const th = ate * Math.PI * 2
    const r = raio(tCamada, th)
    const alvo = imprimindo
      ? new THREE.Vector3(Math.cos(th) * r, tCamada * ALTURA + 0.01, Math.sin(th) * r)
      : new THREE.Vector3(1.4, ALTURA + 0.45, 0.6)
    cabeca.position.lerp(alvo, imprimindo ? 1 : Math.min(1, dt * 2.5))
    luzPonta.intensity = imprimindo ? 2.5 + Math.sin(tempo * 30) * 0.4 : 0.3
    // giro: arrastar com o dedo/mouse, ou girar devagar sozinho
    if (!arrastando) {
      velGiro *= 0.94
      giro += velGiro + dt * 0.18
    }
    mundo.rotation.y = giro
  }

  function desenhar() {
    renderer.render(cena, camera)
  }

  function loop(agora: number) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000)
    ultimo = agora
    quadro(dt)
    desenhar()
    if (rodando) raf = requestAnimationFrame(loop)
  }

  function ajustar() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // enquadra mais de longe em telas estreitas
    const dist = (w < 600 ? 7.6 : w / h < 1 ? 9.8 : 8.5) / Math.min(1, w / h + 0.15)
    camera.position.set(0, 3.7, dist)
    camera.lookAt(0, 1.12, 0)
    camera.updateProjectionMatrix()
    if (!rodando) { quadro(0); desenhar() }
  }

  const ro = new ResizeObserver(ajustar)
  ro.observe(canvas)
  ajustar()

  // arrastar para girar (sem bloquear a rolagem vertical no celular)
  const down = (e: PointerEvent) => { arrastando = true; xAnt = e.clientX; canvas.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => {
    if (!arrastando) return
    const dx = (e.clientX - xAnt) * 0.008
    xAnt = e.clientX
    giro += dx
    velGiro = dx
    if (!rodando) { quadro(0); desenhar() }
  }
  const up = () => { arrastando = false }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  function iniciar() {
    if (rodando || opcoes.reduzido) return
    rodando = true
    ultimo = performance.now()
    raf = requestAnimationFrame(loop)
  }
  function pausar() {
    rodando = false
    cancelAnimationFrame(raf)
  }
  // só anima quando o hero está na tela e a aba está aberta
  let naTela = true
  const io = new IntersectionObserver(([e]) => { naTela = e.isIntersecting; if (naTela && !document.hidden) iniciar(); else pausar() })
  io.observe(canvas)
  const vis = () => (document.hidden || !naTela ? pausar() : iniciar())
  document.addEventListener('visibilitychange', vis)
  if (opcoes.reduzido) { quadro(0); desenhar() } else iniciar()

  return () => {
    pausar()
    ro.disconnect()
    io.disconnect()
    document.removeEventListener('visibilitychange', vis)
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    cena.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      mats.forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose() })
    })
    renderer.dispose()
  }
}
