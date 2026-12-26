import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { useVitrine } from '../App'
import { Icone, Quantidade } from '../componentes'
import Nome3D, { type Letra } from '../Nome3D'
import { apagarFotoCliente, enviarFotoCliente, linkFotoCliente, linkInstagram, linkWhats, numeroWhats, tomDaCor } from '../api'
import { BONECO, CABELOS, FORMAS, PELES, ROUPAS, nomeDe, type Boneco } from '../boneco'

const Boneco3D = lazy(() => import('../Boneco3D'))

type Tipo = 'nome' | 'miniatura' | 'chaveiro' | 'decoracao' | 'util' | 'outra'
const TIPOS: Record<Tipo, string> = { nome: 'Nome ou placa', miniatura: 'Miniatura de pessoa', chaveiro: 'Chaveiro', decoracao: 'Decoração', util: 'Peça útil ou reposição', outra: 'Outra ideia' }
const IDEIAS: Record<Tipo, string> = {
  nome: 'Onde vai ficar, detalhes importantes',
  miniatura: 'Pose, roupa, objeto na mão, tatuagem, profissão, pet junto',
  chaveiro: 'Formato, desenho ou logo, detalhes importantes',
  decoracao: 'O que é, onde vai ficar, estilo que você gosta',
  util: 'Para que serve, medidas, de qual aparelho ou móvel é',
  outra: 'Conte o que você imaginou',
}
const CORES = ['Dourado', 'Preto', 'Branco', 'Prata', 'Vermelho', 'Rosa', 'Roxo', 'Azul', 'Verde', 'Amarelo', 'Laranja']
const MAX_FOTOS = 4

type FotoCliente = { chave: number; previa: string; id?: string; erro?: string }

export default function Personalizar() {
  const { vitrine } = useVitrine()
  const s = vitrine?.loja.site ?? {}
  const insta = linkInstagram(s.instagram)
  const [f, setF] = useState(() => {
    const q = new URLSearchParams(location.search)
    const cor = q.get('cor') || '', tipo = q.get('tipo') || ''
    return { tipo: (tipo in TIPOS ? tipo : 'nome') as Tipo, texto: (q.get('texto') || '').slice(0, 16), letra: 'cursiva' as Letra, cor: CORES.includes(cor) ? cor : 'Dourado', tamanho: '', qtd: 1, ideia: '', quando: '' }
  })
  const [b, setB] = useState<Boneco>(BONECO)
  const [montou, setMontou] = useState(false)
  const [sem3d, setSem3d] = useState(false)
  const [fotos, setFotos] = useState<FotoCliente[]>([])
  const [erro, setErro] = useState('')
  const set = (c: Partial<typeof f>) => { setF((x) => ({ ...x, ...c })); setErro('') }
  const mexer = (c: Partial<Boneco>) => { setB((x) => ({ ...x, ...c })); setMontou(true) }
  const ehNome = f.tipo === 'nome' || f.tipo === 'chaveiro'
  const mini = f.tipo === 'miniatura'
  const enviando = fotos.some((x) => !x.id && !x.erro)
  useEffect(() => { document.title = 'Personalizar | Duex 3D Store' }, [])

  const juntar = (lista: File[]) => {
    setErro('')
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

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const prontas = fotos.filter((x) => x.id)
    const falta = (m: string, id: string) => { setErro(m); document.getElementById(id)?.focus() }
    if (f.tipo === 'nome' && !f.texto.trim()) return falta('Escreva o nome ou a frase da peça.', 'texto')
    if (!prontas.length && f.ideia.trim().length < 5) {
      if (mini && !montou) return falta('Mande uma foto da pessoa ou monte a miniatura.', 'fotos')
      if (f.tipo === 'chaveiro' && !f.texto.trim()) return falta('Escreva o texto do chaveiro ou mande uma imagem.', 'texto')
      if (!ehNome && !mini) return falta('Conte sua ideia em uma frase ou mande uma foto.', 'ideia')
    }
    const l = [`Olá! Quero uma peça personalizada: *${TIPOS[f.tipo]}*`, '']
    if (f.texto.trim()) l.push(`${mini ? 'Nome na base' : 'Texto'}: ${f.texto.trim()}`)
    if (ehNome && f.texto.trim()) l.push(`Letra: ${f.letra === 'cursiva' ? 'cursiva' : 'reta'}`)
    if (!mini) l.push(`Cor: ${f.cor}`)
    if (mini && montou) {
      const extras = [b.oculos && 'óculos', b.barba && 'barba'].filter(Boolean).join(' e ')
      l.push(`Pele: ${nomeDe(PELES, b.pele).toLowerCase()}`)
      l.push(b.cabelo === 'careca' ? 'Sem cabelo' : `Cabelo: ${FORMAS.find(([v]) => v === b.cabelo)![1].toLowerCase()}, ${nomeDe(CABELOS, b.corCabelo).toLowerCase()}`)
      l.push(b.traje === 'vestido' ? `Vestido: ${nomeDe(ROUPAS, b.roupa).toLowerCase()}` : `Roupa: camiseta ${nomeDe(ROUPAS, b.roupa).toLowerCase()}, calça ${nomeDe(ROUPAS, b.calca).toLowerCase()}`)
      if (extras) l.push(`Com ${extras}`)
    }
    if (f.tamanho.trim()) l.push(`Tamanho: ${f.tamanho.trim()}`)
    l.push(`Quantidade: ${f.qtd}`)
    if (f.quando) l.push(`Preciso até: ${f.quando.split('-').reverse().join('/')}`)
    if (f.ideia.trim()) l.push('', f.ideia.trim())
    if (prontas.length) l.push('', prontas.length === 1 ? 'Foto:' : 'Fotos:', ...prontas.map((x) => linkFotoCliente(x.id!)))
    else if (mini) l.push('', 'Vou mandar a foto aqui na conversa.')
    window.open(linkWhats(s.whatsapp, l.join('\n')), '_blank', 'noopener')
  }

  const campoFotos = <Fotos fotos={fotos} mini={mini} opcional={ehNome} juntar={juntar} tirar={tirar} />
  const capa = fotos[0]?.previa

  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Personalizar</h1><p>Monte o pedido e envie pelo WhatsApp. Respondemos com o valor e o prazo antes de começar.</p></div>
      <form onSubmit={enviar} noValidate>
        <fieldset className="campo tipo"><legend>O que você quer imprimir?</legend>
          <div className="opcoes">{(Object.keys(TIPOS) as Tipo[]).map((t) => <label key={t}><input type="radio" name="tipo" checked={f.tipo === t} onChange={() => set({ tipo: t })} />{TIPOS[t]}</label>)}</div>
        </fieldset>
        <div className={'personalizar' + (mini ? ' mini' : '')}>
          <div className="personalizar-previa">
            {ehNome ? <Nome3D texto={f.texto} cor={tomDaCor(f.cor)} letra={f.letra} argola={f.tipo === 'chaveiro'} />
              : mini ? (
                <div className="palco-boneco">
                  {sem3d ? <p>Seu aparelho não abriu a prévia em 3D. As escolhas abaixo vão no pedido do mesmo jeito.</p>
                    : <Suspense fallback={<p>Montando a miniatura</p>}><Boneco3D boneco={b} nome={f.texto.trim()} aoFalhar={() => setSem3d(true)} /></Suspense>}
                  {capa && <img src={capa} alt="Foto enviada" />}
                </div>
              ) : capa ? <img className="referencia" src={capa} alt="Sua referência" /> : null}
          </div>
          <div className="personalizar-campos">
            {ehNome && <p className="nota">A prévia é para dar uma ideia. A cor e o acabamento reais variam com o filamento.</p>}
            {mini && <p className="nota">Arraste o boneco para girar. Ele é só uma ideia: a peça final é modelada a partir da foto.</p>}
            {!ehNome && campoFotos}
            {mini && <Montar b={b} mexer={mexer} />}
            <label className="campo"><span>{mini ? 'Nome na base' : 'Nome ou frase na peça'} {f.tipo !== 'nome' && <small>opcional</small>}</span><input id="texto" value={f.texto} onChange={(e) => set({ texto: e.target.value })} maxLength={16} placeholder="Até 16 letras" autoComplete="off" /></label>
            {ehNome && (
              <fieldset className="campo"><legend>Tipo de letra</legend>
                <div className="opcoes">
                  <label className="amostra-cursiva"><input type="radio" name="letra" checked={f.letra === 'cursiva'} onChange={() => set({ letra: 'cursiva' })} />Cursiva</label>
                  <label className="amostra-larga"><input type="radio" name="letra" checked={f.letra === 'larga'} onChange={() => set({ letra: 'larga' })} />Reta</label>
                </div>
              </fieldset>
            )}
            {!mini && (
              <fieldset className="campo"><legend>Cor <small>confirmamos se temos no estoque</small></legend>
                <div className="opcoes">{CORES.map((c) => <label key={c}><input type="radio" name="cor" checked={f.cor === c} onChange={() => set({ cor: c })} /><i style={{ background: tomDaCor(c) }} />{c}</label>)}</div>
              </fieldset>
            )}
            {ehNome && campoFotos}
            <label className="campo"><span>{mini ? 'Mais detalhes' : 'Conte sua ideia'} {(ehNome || mini) && <small>opcional</small>}</span><textarea id="ideia" rows={3} value={f.ideia} onChange={(e) => set({ ideia: e.target.value })} maxLength={600} placeholder={IDEIAS[f.tipo]} /></label>
            <div className="dois">
              <label className="campo"><span>Tamanho <small>opcional</small></span><input value={f.tamanho} onChange={(e) => set({ tamanho: e.target.value })} maxLength={60} placeholder={mini ? 'Ex.: 12 cm de altura' : 'Ex.: 15 cm de largura'} /></label>
              <label className="campo"><span>Preciso até <small>opcional</small></span><input type="date" value={f.quando} onChange={(e) => set({ quando: e.target.value })} /></label>
            </div>
            <div className="campo"><span>Quantidade</span><Quantidade valor={f.qtd} mudar={(qtd) => set({ qtd })} /></div>
            {erro && <p className="erro" role="alert">{erro}</p>}
            {numeroWhats(s.whatsapp) ? <button className="btn ouro" disabled={enviando}>{enviando ? 'Enviando a foto' : <>{Icone.whats} Enviar pelo WhatsApp</>}</button>
              : <p className="aviso">O WhatsApp da loja ainda não está disponível.{insta && <> Chame no <a href={insta} target="_blank" rel="noreferrer">Instagram</a>.</>}</p>}
          </div>
        </div>
      </form>
    </div>
  )
}

function Fotos({ fotos, mini, opcional, juntar, tirar }: { fotos: FotoCliente[]; mini: boolean; opcional: boolean; juntar: (l: File[]) => void; tirar: (f: FotoCliente) => void }) {
  const arq = useRef<HTMLInputElement>(null)
  const falhou = fotos.find((x) => x.erro)
  return (
    <div className="campo">
      <span>{mini ? 'Foto da pessoa' : 'Foto ou desenho de referência'} {opcional && <small>opcional</small>}</span>
      {mini && <small className="dica">De frente, com o rosto bem iluminado. Uma de corpo inteiro ajuda na roupa e na pose.</small>}
      {fotos.length > 0 && (
        <ul className="fotos">
          {fotos.map((x, i) => (
            <li key={x.chave} className={x.erro ? 'falhou' : x.id ? '' : 'subindo'}>
              <img src={x.previa} alt={`Foto ${i + 1}`} />
              <button type="button" onClick={() => tirar(x)} aria-label={`Tirar foto ${i + 1}`}>{Icone.fechar}</button>
            </li>
          ))}
        </ul>
      )}
      {fotos.length < MAX_FOTOS && <button type="button" id="fotos" className="soltar" onClick={() => arq.current?.click()}>{Icone.foto}{fotos.length ? 'Adicionar outra foto' : 'Escolher foto'}</button>}
      <input ref={arq} type="file" accept="image/*" multiple hidden onChange={(e) => { juntar([...(e.target.files ?? [])]); e.target.value = '' }} />
      {falhou && <p className="erro" role="alert">{falhou.erro} Você também pode mandar a foto na conversa do WhatsApp.</p>}
      <small className="dica">A foto vai só para a loja, por um link privado, e é apagada depois de 45 dias.</small>
    </div>
  )
}

function Montar({ b, mexer }: { b: Boneco; mexer: (c: Partial<Boneco>) => void }) {
  const tons = (rotulo: string, lista: [string, string][], chave: 'pele' | 'corCabelo' | 'roupa' | 'calca') => (
    <fieldset className="campo"><legend>{rotulo} <small>{nomeDe(lista, b[chave])}</small></legend>
      <div className="tons">{lista.map(([n, c]) => <button key={c} type="button" role="radio" aria-checked={b[chave] === c} aria-label={n} title={n} style={{ background: c }} onClick={() => mexer({ [chave]: c })} />)}</div>
    </fieldset>
  )
  return (
    <div className="montar">
      <h2>Monte a miniatura</h2>
      <fieldset className="campo"><legend>Cabelo</legend>
        <div className="opcoes">{FORMAS.map(([v, n]) => <label key={v}><input type="radio" name="cabelo" checked={b.cabelo === v} onChange={() => mexer({ cabelo: v })} />{n}</label>)}</div>
      </fieldset>
      {(b.cabelo !== 'careca' || b.barba) && tons('Cor do cabelo', CABELOS, 'corCabelo')}
      {tons('Pele', PELES, 'pele')}
      <fieldset className="campo"><legend>Roupa</legend>
        <div className="opcoes">
          <label><input type="radio" name="traje" checked={b.traje === 'camiseta'} onChange={() => mexer({ traje: 'camiseta' })} />Camiseta e calça</label>
          <label><input type="radio" name="traje" checked={b.traje === 'vestido'} onChange={() => mexer({ traje: 'vestido' })} />Vestido</label>
        </div>
      </fieldset>
      {tons(b.traje === 'vestido' ? 'Cor do vestido' : 'Cor da camiseta', ROUPAS, 'roupa')}
      {b.traje === 'camiseta' && tons('Cor da calça', ROUPAS, 'calca')}
      <fieldset className="campo"><legend>Detalhes</legend>
        <div className="opcoes">
          <label><input type="checkbox" checked={b.oculos} onChange={(e) => mexer({ oculos: e.target.checked })} />Óculos</label>
          <label><input type="checkbox" checked={b.barba} onChange={(e) => mexer({ barba: e.target.checked })} />Barba</label>
        </div>
      </fieldset>
    </div>
  )
}
