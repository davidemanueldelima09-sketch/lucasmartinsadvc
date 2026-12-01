import { unzipSync, strFromU8 } from 'fflate'

export interface DadosFatiador {
  /** gramas por filamento/extrusora */
  gramas: number[]
  horas: number
  tipos: string[]
  cores: string[]
  origem: string
}

// g por metro de filamento 1,75 mm (densidade aproximada por material)
const DENSIDADE: Record<string, number> = { PLA: 1.24, PETG: 1.27, ABS: 1.04, ASA: 1.07, TPU: 1.21, NYLON: 1.14, PC: 1.2 }
const gPorMetro = (tipo = 'PLA') => Math.PI * 0.0875 ** 2 * 100 * (DENSIDADE[tipo.toUpperCase().replace(/[^A-Z]/g, '')] ?? 1.24)

/** "1d 2h 3m 4s" → horas */
function tempoTexto(t: string): number {
  let s = 0
  for (const [, n, u] of t.matchAll(/(\d+(?:\.\d+)?)\s*([dhms])/gi)) s += Number(n) * ({ d: 86400, h: 3600, m: 60, s: 1 } as Record<string, number>)[u.toLowerCase()]
  return s / 3600
}

const lista = (v: string) => v.split(/[,;]/).map((x) => x.trim()).filter(Boolean)
const nums = (v: string) => lista(v).map(Number).filter((n) => Number.isFinite(n))

function lerGcode(txt: string, origem: string): DadosFatiador | null {
  const pega = (re: RegExp) => txt.match(re)?.[1]
  const tipos = lista(pega(/^;\s*filament_type\s*=\s*(.+)$/m) ?? '')
  const cores = lista(pega(/^;\s*filament_colou?r\s*=\s*(.+)$/m) ?? '')
  let gramas: number[] = []
  const g1 = pega(/^;\s*filament used \[g\]\s*=\s*(.+)$/m)
  const g2 = pega(/^;\s*total filament weight \[g\]\s*[:=]\s*(.+)$/m)
  if (g1) gramas = nums(g1)
  else if (g2) gramas = nums(g2)
  else {
    // Cura: ;Filament used: 1.234m, 0.5m
    const cura = pega(/^;Filament used:\s*(.+)$/m)
    if (cura) gramas = lista(cura).map((x, i) => parseFloat(x) * gPorMetro(tipos[i]))
  }
  let horas = 0
  const t1 = pega(/^;\s*estimated printing time(?: \(normal mode\))?\s*=\s*(.+)$/m)
  const t2 = pega(/total estimated time:\s*([^;\n]+)/m)
  const t3 = pega(/^;TIME:(\d+)/m)
  const t4 = pega(/^;PRINT\.TIME:(\d+)/m)
  if (t1) horas = tempoTexto(t1)
  else if (t2) horas = tempoTexto(t2)
  else if (t3) horas = Number(t3) / 3600
  else if (t4) horas = Number(t4) / 3600
  gramas = gramas.filter((g) => g > 0)
  if (!gramas.length && !horas) return null
  return { gramas, horas, tipos, cores, origem }
}

function ler3mf(buf: Uint8Array): DadosFatiador | null {
  const arquivos = unzipSync(buf, { filter: (f) => /slice_info\.config$|plate_\d+\.gcode$/i.test(f.name) })
  const info = Object.entries(arquivos).find(([n]) => /slice_info\.config$/i.test(n))
  if (info) {
    const xml = new DOMParser().parseFromString(strFromU8(info[1]), 'text/xml')
    const placas = [...xml.getElementsByTagName('plate')]
    let horas = 0
    const porFil = new Map<string, { g: number; tipo: string; cor: string }>()
    for (const p of placas) {
      for (const m of p.getElementsByTagName('metadata')) if (m.getAttribute('key') === 'prediction') horas += Number(m.getAttribute('value') || 0) / 3600
      for (const f of p.getElementsByTagName('filament')) {
        const id = f.getAttribute('id') || String(porFil.size)
        const e = porFil.get(id) ?? { g: 0, tipo: f.getAttribute('type') || '', cor: f.getAttribute('color') || '' }
        e.g += Number(f.getAttribute('used_g') || 0)
        porFil.set(id, e)
      }
    }
    const fils = [...porFil.values()].filter((x) => x.g > 0)
    if (fils.length || horas)
      return { gramas: fils.map((x) => x.g), horas, tipos: fils.map((x) => x.tipo), cores: fils.map((x) => x.cor), origem: `3MF (${placas.length} placa${placas.length === 1 ? '' : 's'})` }
  }
  const gc = Object.entries(arquivos).find(([n]) => /\.gcode$/i.test(n))
  if (gc) return lerGcode(strFromU8(gc[1]), '3MF')
  return null
}

export async function lerArquivoFatiador(arq: File): Promise<DadosFatiador> {
  const nome = arq.name.toLowerCase()
  if (nome.endsWith('.bgcode')) throw new Error('Arquivo .bgcode (binário da Prusa) não é lido. No PrusaSlicer, exporte como G-code comum (desmarque "G-code binário").')
  if (nome.endsWith('.stl') || nome.endsWith('.obj') || nome.endsWith('.step'))
    throw new Error('Este arquivo é só o modelo 3D. Fatie no seu programa (Bambu Studio, Orca, Prusa, Cura) e envie o G-code ou o 3MF fatiado.')
  if (nome.endsWith('.3mf')) {
    const r = ler3mf(new Uint8Array(await arq.arrayBuffer()))
    if (!r) throw new Error('Este 3MF não tem dados de fatiamento. Fatie antes de salvar (no Bambu Studio/Orca: "Fatiar placa" e depois "Exportar 3MF fatiado").')
    return r
  }
  // G-code pode ser enorme: os dados ficam no começo e no fim
  const MB = 1024 * 1024
  const partes = arq.size > 4 * MB ? [arq.slice(0, 2 * MB), arq.slice(arq.size - 2 * MB)] : [arq]
  const txt = (await Promise.all(partes.map((p) => p.text()))).join('\n')
  const r = lerGcode(txt, 'G-code')
  if (!r) throw new Error('Não encontrei peso nem tempo neste arquivo. Envie um G-code gerado pelo PrusaSlicer, OrcaSlicer, Bambu Studio ou Cura.')
  return r
}
