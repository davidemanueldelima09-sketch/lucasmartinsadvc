import { useEffect, useState, type FormEvent } from 'react'
import { useVitrine } from '../App'
import { Icone, Quantidade } from '../componentes'
import { Fotos, useFotos } from '../Fotos'
import { cpfValido, criarPersonalizado, linkWhats, mascaraCep, mascaraCpf, mascaraTel, numeroWhats } from '../api'

const VAZIO = { nome: '', whatsapp: '', cpf: '', cep: '', rua: '', bairro: '', cidade: '', produto: '', quantidade: 1, detalhes: '' }
type Dados = typeof VAZIO
type Erros = Partial<Record<keyof Dados | 'foto' | 'geral', string>>

export default function PedidoPersonalizado() {
  const { vitrine } = useVitrine()
  const whats = vitrine?.loja.site.whatsapp
  const [d, setD] = useState<Dados>(VAZIO)
  const [erros, setErros] = useState<Erros>({})
  const [enviando, setEnviando] = useState(false)
  const [numero, setNumero] = useState('')
  const fProduto = useFotos()
  const fExemplo = useFotos()
  const subindo = fProduto.enviando || fExemplo.enviando
  useEffect(() => { document.title = 'Pedidos personalizados | Duex 3D Store' }, [])

  const set = (c: Partial<Dados>) => {
    setD((x) => ({ ...x, ...c }))
    setErros((e) => { const n = { ...e, geral: undefined }; for (const k of Object.keys(c)) delete n[k as keyof Dados]; return n })
  }
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const er: Erros = {}
    if (d.nome.trim().length < 2) er.nome = 'Escreva seu nome.'
    if (d.whatsapp.replace(/\D/g, '').length < 10) er.whatsapp = 'Escreva o número com DDD.'
    if (!cpfValido(d.cpf)) er.cpf = 'Confira o CPF.'
    if (d.cep && d.cep.replace(/\D/g, '').length !== 8) er.cep = 'O CEP tem 8 números.'
    if (d.rua.trim().length < 4) er.rua = 'Escreva a rua e o número.'
    if (d.cidade.trim().length < 2) er.cidade = 'Escreva a cidade.'
    if (d.produto.trim().length < 2) er.produto = 'Escreva o nome do produto.'
    if (!fProduto.ids.length) er.foto = 'Mande pelo menos uma foto do produto.'
    setErros(er)
    // leva a pessoa ao primeiro campo com erro, na ordem da tela
    const primeiro = ['nome', 'whatsapp', 'cpf', 'cep', 'rua', 'cidade', 'produto', 'foto'].find((k) => k in er)
    if (primeiro) { const el = document.getElementById('c-' + primeiro); el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return }
    setEnviando(true)
    try {
      setNumero(await criarPersonalizado({ ...d, fotosProduto: fProduto.ids, fotosExemplo: fExemplo.ids }))
      scrollTo({ top: 0 })
    } catch (ex) { setErros({ geral: (ex as Error).message }) }
    setEnviando(false)
  }

  if (numero) {
    const msg = `Olá! Fiz o pedido personalizado *${numero}* no site da Duex 3D.\n\n${d.quantidade}× ${d.produto.trim()}\nNome: ${d.nome.trim()}`
    return (
      <div className="pagina pedido-feito">
        <h1>Pedido {numero} recebido</h1>
        <p>Vamos olhar as fotos e chamar você no WhatsApp com o valor e o prazo. A peça só começa depois que você aprovar.</p>
        {numeroWhats(whats) && <a className="btn ouro" href={linkWhats(whats, msg)} target="_blank" rel="noreferrer">{Icone.whats} Avisar no WhatsApp</a>}
        <a className="btn linha" href="/catalogo">Ver catálogo</a>
      </div>
    )
  }

  const campo = (k: keyof Dados, rotulo: string, p: React.InputHTMLAttributes<HTMLInputElement>, mascara?: (v: string) => string, opcional?: boolean) => (
    <label className="campo"><span>{rotulo} {opcional && <small>opcional</small>}</span>
      <input id={'c-' + k} value={d[k]} onChange={(e) => set({ [k]: mascara ? mascara(e.target.value) : e.target.value })} aria-invalid={!!erros[k]} {...p} />
      {erros[k] && <em className="erro">{erros[k]}</em>}
    </label>
  )
  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Pedidos personalizados</h1><p>Mande as fotos e seus dados. Respondemos no WhatsApp com o valor e o prazo antes de começar.</p></div>
      <form className="pedido" onSubmit={enviar} noValidate>
        <section className="dados">
          <h2>Seus dados</h2>
          {campo('nome', 'Nome completo', { autoComplete: 'name', maxLength: 80 })}
          <div className="dois">
            {campo('whatsapp', 'WhatsApp', { type: 'tel', inputMode: 'tel', autoComplete: 'tel-national', placeholder: '(88) 99999-1234' }, mascaraTel)}
            {campo('cpf', 'CPF', { inputMode: 'numeric', autoComplete: 'off', placeholder: '000.000.000-00' }, mascaraCpf)}
          </div>
          {campo('rua', 'Rua e número', { autoComplete: 'street-address', maxLength: 160, placeholder: 'Rua, número e complemento' })}
          <div className="dois">
            {campo('bairro', 'Bairro', { autoComplete: 'address-level3', maxLength: 80 }, undefined, true)}
            {campo('cep', 'CEP', { inputMode: 'numeric', autoComplete: 'postal-code', placeholder: '00000-000' }, mascaraCep, true)}
          </div>
          {campo('cidade', 'Cidade e estado', { autoComplete: 'address-level2', maxLength: 80, placeholder: 'Sobral - CE' })}
          <p className="nota">CPF e endereço ficam guardados só para a loja, para fazer o seu pedido e a entrega.</p>
        </section>
        <section className="dados">
          <h2>A peça</h2>
          {campo('produto', 'Nome do produto', { maxLength: 100, placeholder: 'Ex.: Suporte de controle' })}
          <Fotos id="c-foto" rotulo="Foto do produto" dica="O que você quer que a gente faça." estado={fProduto} erro={fProduto.ids.length ? undefined : erros.foto} />
          <Fotos id="c-exemplo" rotulo="Foto de exemplo" dica="Uma referência de cor, tamanho ou estilo." opcional estado={fExemplo} />
          <div className="campo"><span>Quantidade</span><Quantidade valor={d.quantidade} mudar={(quantidade) => set({ quantidade })} /></div>
          <label className="campo"><span>Detalhes <small>opcional</small></span><textarea rows={4} value={d.detalhes} onChange={(e) => set({ detalhes: e.target.value })} maxLength={1000} placeholder="Cor, tamanho, texto na peça, data que você precisa" /></label>
          <div className="fecho">
            <p>Nada é cobrado aqui.</p>
            {erros.geral && <p className="erro" role="alert">{erros.geral}</p>}
            <button className="btn ouro" disabled={enviando || subindo}>{subindo ? 'Enviando as fotos' : enviando ? 'Enviando o pedido' : 'Enviar pedido'}</button>
          </div>
        </section>
      </form>
    </div>
  )
}
