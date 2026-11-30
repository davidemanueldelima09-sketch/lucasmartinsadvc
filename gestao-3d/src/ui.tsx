import { useEffect, type ReactNode } from 'react'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const R$ = (n: number) => (Number.isFinite(n) ? brl.format(n) : '—')
export const pct = (n: number) => (Number.isFinite(n) ? `${(n * 100).toFixed(1).replace('.', ',')}%` : '—')
export const gramas = (g: number) => (Math.abs(g) >= 1000 ? `${(g / 1000).toFixed(2).replace('.', ',')} kg` : `${Math.round(g)} g`)
export const dataBR = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '')
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const mesCurto = (ym: string) => `${MESES[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`
export const mesLongo = (ym: string) =>
  new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

export function Campo({ label, children, dica, largo }: { label: string; children: ReactNode; dica?: string; largo?: boolean }) {
  return (
    <label className={'campo' + (largo ? ' largo' : '')}>
      <span>{label}</span>
      {children}
      {dica && <small>{dica}</small>}
    </label>
  )
}

export function Num({
  value,
  onChange,
  step = 'any',
  min = 0,
  ...rest
}: { value: number; onChange: (n: number) => void; step?: string; min?: number; placeholder?: string; autoFocus?: boolean }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step={step}
      min={min}
      value={Number.isFinite(value) ? value : ''}
      onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
      onFocus={(e) => e.target.select()}
      {...rest}
    />
  )
}

export function Modal({ titulo, onClose, children, rodape }: { titulo: string; onClose: () => void; children: ReactNode; rodape?: ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <header>
          <h2>{titulo}</h2>
          <button className="btn-icone" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </header>
        <div className="modal-corpo">{children}</div>
        {rodape && <footer>{rodape}</footer>}
      </div>
    </div>
  )
}

export function Vazio({ titulo, texto, acao }: { titulo: string; texto: string; acao?: ReactNode }) {
  return (
    <div className="vazio">
      <strong>{titulo}</strong>
      <p>{texto}</p>
      {acao}
    </div>
  )
}

export function Cabecalho({ titulo, sub, children }: { titulo: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="cabecalho">
      <div>
        <h1>{titulo}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="cabecalho-acoes">{children}</div>
    </div>
  )
}

export const confirmar = (msg: string) => window.confirm(msg)
