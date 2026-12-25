import { useEffect, useState, type FormEvent } from 'react'
import { useVitrine } from '../App'
import { Icone, Quantidade } from '../componentes'
import Nome3D, { type Letra } from '../Nome3D'
import { linkInstagram, linkWhats, numeroWhats, tomDaCor } from '../api'

const TIPOS = ['Nome ou placa', 'Miniatura de pessoa', 'Chaveiro', 'Decoração', 'Peça útil ou reposição', 'Outra ideia']
const CORES = ['Dourado', 'Preto', 'Branco', 'Prata', 'Vermelho', 'Rosa', 'Roxo', 'Azul', 'Verde', 'Amarelo', 'Laranja']

export default function Personalizar() {
  const { vitrine } = useVitrine()
  const s = vitrine?.loja.site ?? {}
  const temWhats = !!numeroWhats(s.whatsapp)
  const insta = linkInstagram(s.instagram)
  const [f, setF] = useState(() => {
    const q = new URLSearchParams(location.search)
    const cor = q.get('cor') || ''
    return { tipo: TIPOS[0], texto: (q.get('texto') || '').slice(0, 16), letra: 'cursiva' as Letra, cor: CORES.includes(cor) ? cor : 'Dourado', tamanho: '', qtd: 1, ideia: '', quando: '', foto: false }
  })
  const [erro, setErro] = useState('')
  const set = (c: Partial<typeof f>) => { setF((x) => ({ ...x, ...c })); setErro('') }
  const ehNome = f.tipo === TIPOS[0] || f.tipo === TIPOS[2]
  useEffect(() => { document.title = 'Personalizar | Duex 3D Store' }, [])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (ehNome && !f.texto.trim()) { setErro('Escreva o nome ou a frase da peça.'); document.getElementById('texto')?.focus(); return }
    if (!ehNome && f.ideia.trim().length < 5) { setErro('Conte em uma frase o que você quer imprimir.'); document.getElementById('ideia')?.focus(); return }
    const msg = [
      'Olá! Quero uma peça personalizada:', '',
      `*${f.tipo}*`,
      f.texto.trim() && `Texto: ${f.texto.trim()}`,
      ehNome && `Letra: ${f.letra === 'cursiva' ? 'cursiva' : 'reta'}`,
      `Cor: ${f.cor}`,
      f.tamanho.trim() && `Tamanho: ${f.tamanho.trim()}`,
      `Quantidade: ${f.qtd}`,
      f.quando && `Preciso até: ${f.quando.split('-').reverse().join('/')}`,
      f.ideia.trim() && `\n${f.ideia.trim()}`,
      f.foto && '\nVou mandar a foto aqui na conversa.',
    ].filter((x) => typeof x === "string").join('\n').replace(/\n{3,}/g, '\n\n')
    window.open(linkWhats(s.whatsapp, msg), '_blank', 'noopener')
  }

  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Personalizar</h1><p>Monte o pedido e envie pelo WhatsApp. Respondemos com o valor e o prazo antes de começar.</p></div>
      <form className="personalizar" onSubmit={enviar} noValidate>
        <div className="personalizar-previa">
          <Nome3D texto={f.texto || (ehNome ? 'Seu nome' : 'Duex')} cor={tomDaCor(f.cor)} letra={f.letra} />
          <p>Prévia para dar uma ideia. A cor e o acabamento reais variam com o filamento.</p>
        </div>
        <div className="personalizar-campos">
          <fieldset className="campo"><legend>O que você quer imprimir?</legend>
            <div className="opcoes">{TIPOS.map((t) => <label key={t}><input type="radio" name="tipo" checked={f.tipo === t} onChange={() => set({ tipo: t })} />{t}</label>)}</div>
          </fieldset>
          <label className="campo"><span>Nome ou frase na peça {!ehNome && <small>opcional</small>}</span><input id="texto" value={f.texto} onChange={(e) => set({ texto: e.target.value })} maxLength={16} placeholder="Até 16 letras" autoComplete="off" /></label>
          {(ehNome || f.texto) && (
            <fieldset className="campo"><legend>Tipo de letra</legend>
              <div className="opcoes">
                <label className="amostra-cursiva"><input type="radio" name="letra" checked={f.letra === 'cursiva'} onChange={() => set({ letra: 'cursiva' })} />Cursiva</label>
                <label className="amostra-larga"><input type="radio" name="letra" checked={f.letra === 'larga'} onChange={() => set({ letra: 'larga' })} />Reta</label>
              </div>
            </fieldset>
          )}
          <fieldset className="campo"><legend>Cor <small>confirmamos se temos no estoque</small></legend>
            <div className="opcoes">{CORES.map((c) => <label key={c}><input type="radio" name="cor" checked={f.cor === c} onChange={() => set({ cor: c })} /><i style={{ background: tomDaCor(c) }} />{c}</label>)}</div>
          </fieldset>
          <div className="dois">
            <label className="campo"><span>Tamanho <small>opcional</small></span><input value={f.tamanho} onChange={(e) => set({ tamanho: e.target.value })} maxLength={60} placeholder="Ex.: 15 cm de largura" /></label>
            <label className="campo"><span>Preciso até <small>opcional</small></span><input type="date" value={f.quando} onChange={(e) => set({ quando: e.target.value })} /></label>
          </div>
          <div className="campo"><span>Quantidade</span><Quantidade valor={f.qtd} mudar={(qtd) => set({ qtd })} /></div>
          <label className="campo"><span>Conte sua ideia {ehNome && <small>opcional</small>}</span><textarea id="ideia" rows={4} value={f.ideia} onChange={(e) => set({ ideia: e.target.value })} maxLength={600} placeholder="Para que serve, detalhes importantes, referência que você viu" /></label>
          <label className="marcar"><input type="checkbox" checked={f.foto} onChange={(e) => set({ foto: e.target.checked })} />Tenho uma foto ou desenho para mandar na conversa</label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          {temWhats ? <button className="btn ouro">{Icone.whats} Enviar pelo WhatsApp</button>
            : <p className="aviso">O WhatsApp da loja ainda não está disponível.{insta && <> Chame no <a href={insta} target="_blank" rel="noreferrer">Instagram</a>.</>}</p>}
        </div>
      </form>
    </div>
  )
}
