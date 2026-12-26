import { useEffect, useState, type FormEvent } from 'react'
import { useVitrine } from '../App'
import { useCarrinho } from '../carrinho'
import { Foto, Icone, Quantidade } from '../componentes'
import { brl, enviarPedido, linkProduto, linkWhats, mascaraTel, numeroWhats, type DadosPedido, type RespostaPedido } from '../api'

const CLIENTE = 'duex:cliente'
const VAZIO: DadosPedido = { nome: '', whatsapp: '', entrega: 'retirada', endereco: '', obs: '' }
type Erros = Partial<Record<'nome' | 'whatsapp' | 'endereco' | 'geral', string>>

const mensagem = (r: RespostaPedido, d: DadosPedido) => [
  `Olá! Fiz o pedido *#${r.numero}* no site da Duex 3D:`, '',
  ...r.itens.map((i) => `• ${i.qtd}× ${i.descricao}: ${brl(i.qtd * i.precoUnit)}`), '',
  `*Total: ${brl(r.total)}*`, '',
  `Nome: ${d.nome}`,
  d.entrega === 'entrega' ? `Entrega: ${d.endereco}` : 'Vou retirar',
  ...(d.obs ? ['', d.obs] : []),
].join('\n')

export default function Pedido() {
  const { vitrine, carregando } = useVitrine()
  const { itens, linhas, alterar, remover, limpar } = useCarrinho()
  const ls = linhas(vitrine?.produtos ?? [])
  const total = ls.reduce((s, l) => s + l.total, 0)
  const s = vitrine?.loja.site ?? {}
  const [d, setD] = useState<DadosPedido>(() => {
    try { return { ...VAZIO, ...JSON.parse(localStorage.getItem(CLIENTE) || '{}'), obs: '' } } catch { return VAZIO }
  })
  const [erros, setErros] = useState<Erros>({})
  const [enviando, setEnviando] = useState(false)
  const [feito, setFeito] = useState<{ r: RespostaPedido; d: DadosPedido } | null>(null)
  const set = (c: Partial<DadosPedido>) => { setD((x) => ({ ...x, ...c })); setErros({}) }
  useEffect(() => { document.title = 'Fazer pedido | Duex 3D Store' }, [])

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const er: Erros = {}
    if (d.nome.trim().length < 2) er.nome = 'Escreva seu nome.'
    if (d.whatsapp.replace(/\D/g, '').length < 10) er.whatsapp = 'Escreva o número com DDD.'
    if (d.entrega === 'entrega' && d.endereco.trim().length < 5) er.endereco = 'Escreva o endereço de entrega.'
    setErros(er)
    const primeiro = Object.keys(er)[0]
    if (primeiro) return document.getElementById('p-' + primeiro)?.focus()
    // os textos das peças vão junto das observações
    const textos = ls.filter((l) => l.item.texto).map((l) => `Texto em ${l.produto.nome} (${l.item.qtd}×): ${l.item.texto}`)
    const obs = [...textos, d.obs.trim()].filter(Boolean).join('\n')
    if (obs.length > 600) return setErros({ geral: 'As observações ficaram longas demais. Resuma um pouco e envie de novo.' })
    const dados = { ...d, nome: d.nome.trim(), endereco: d.endereco.trim(), obs }
    setEnviando(true)
    try {
      const { obs: _, ...lembrar } = d
      try { localStorage.setItem(CLIENTE, JSON.stringify(lembrar)) } catch { /* sem armazenamento */ }
      const r = await enviarPedido({ ...dados, obs: obs.replace(/\n+/g, ' | ') }, ls.map((l) => ({ produtoId: l.produto.id, qtd: l.item.qtd, cor: l.item.cor })))
      setFeito({ r, d: dados })
      limpar()
      scrollTo({ top: 0 })
    } catch (ex) {
      setErros({ geral: (ex as Error).message })
    }
    setEnviando(false)
  }

  if (feito) {
    const tem = numeroWhats(feito.r.whatsapp)
    return (
      <div className="pagina pedido-feito">
        <h1>Pedido #{feito.r.numero} recebido</h1>
        <p>{tem ? 'Falta um passo: envie o resumo no WhatsApp para combinarmos pagamento, prazo e entrega.' : 'Vamos chamar você no WhatsApp para combinar pagamento, prazo e entrega.'}</p>
        {tem && <a className="btn ouro" href={linkWhats(feito.r.whatsapp, mensagem(feito.r, feito.d))} target="_blank" rel="noreferrer">{Icone.whats} Enviar no WhatsApp</a>}
        <ul className="resumo">{feito.r.itens.map((i, k) => <li key={k}><span>{i.qtd}× {i.descricao}</span><b>{brl(i.qtd * i.precoUnit)}</b></li>)}<li className="resumo-total"><span>Total</span><b>{brl(feito.r.total)}</b></li></ul>
        <a className="btn linha" href="/catalogo">Voltar ao catálogo</a>
      </div>
    )
  }

  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Fazer pedido</h1></div>
      {itens.length > 0 && !vitrine && carregando ? <div className="esqueleto baixo" /> : ls.length === 0 ? (
        <div className="caminhos">
          <a href="/catalogo"><h2>Escolher do catálogo</h2><p>Peças prontas para pedir, com preço na hora.</p><span className="btn ouro">Ver catálogo</span></a>
          <a href="/pedidos-personalizados"><h2>Pedir sob medida</h2><p>Mande a foto do que você quer. O valor sai pelo WhatsApp.</p><span className="btn linha">Pedido personalizado</span></a>
        </div>
      ) : (
        <form className="pedido" onSubmit={enviar} noValidate>
          <section>
            <h2>Peças</h2>
            <ul className="itens">
              {ls.map(({ idx, item, produto, total: t }) => (
                <li key={idx}>
                  <a href={linkProduto(produto)} tabIndex={-1} aria-hidden><Foto src={produto.fotos[0]} alt="" /></a>
                  <div>
                    <a href={linkProduto(produto)}>{produto.nome}</a>
                    {item.cor && <small>Cor: {item.cor}</small>}
                    {item.texto && <small>Texto: {item.texto}</small>}
                    <div className="item-pe"><Quantidade valor={item.qtd} mudar={(n) => alterar(idx, n)} /><button type="button" className="tirar" onClick={() => remover(idx)} aria-label={`Tirar ${produto.nome}`}>{Icone.lixo}</button><b>{brl(t)}</b></div>
                  </div>
                </li>
              ))}
            </ul>
            <a className="mais-pecas" href="/catalogo">Adicionar mais peças</a>
          </section>
          <section className="dados">
            <h2>Seus dados</h2>
            <label className="campo"><span>Nome</span><input id="p-nome" value={d.nome} onChange={(e) => set({ nome: e.target.value })} autoComplete="name" maxLength={80} aria-invalid={!!erros.nome} />{erros.nome && <em className="erro">{erros.nome}</em>}</label>
            <label className="campo"><span>WhatsApp</span><input id="p-whatsapp" value={d.whatsapp} onChange={(e) => set({ whatsapp: mascaraTel(e.target.value) })} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(88) 99999-1234" aria-invalid={!!erros.whatsapp} />{erros.whatsapp && <em className="erro">{erros.whatsapp}</em>}</label>
            <fieldset className="campo"><legend>Como quer receber?</legend>
              <div className="opcoes">
                <label><input type="radio" name="entrega" checked={d.entrega === 'retirada'} onChange={() => set({ entrega: 'retirada' })} />Vou retirar</label>
                <label><input type="radio" name="entrega" checked={d.entrega === 'entrega'} onChange={() => set({ entrega: 'entrega' })} />Quero entrega</label>
              </div>
              {s.entrega && <small>{s.entrega}</small>}
            </fieldset>
            {d.entrega === 'entrega' && <label className="campo"><span>Endereço</span><textarea id="p-endereco" rows={2} value={d.endereco} onChange={(e) => set({ endereco: e.target.value })} autoComplete="street-address" placeholder="Rua, número, bairro, cidade e CEP" maxLength={300} aria-invalid={!!erros.endereco} />{erros.endereco && <em className="erro">{erros.endereco}</em>}</label>}
            <label className="campo"><span>Observações <small>opcional</small></span><textarea rows={3} value={d.obs} onChange={(e) => set({ obs: e.target.value })} placeholder="Tamanho, detalhe, data que você precisa" maxLength={500} /></label>
            <div className="fecho">
              <div><span>Total das peças</span><strong>{brl(total)}</strong></div>
              <p>Frete e pagamento são combinados no WhatsApp. Nada é cobrado aqui.</p>
              {erros.geral && <p className="erro" role="alert">{erros.geral}</p>}
              <button className="btn ouro" disabled={enviando}>{enviando ? 'Enviando' : 'Enviar pedido'}</button>
            </div>
          </section>
        </form>
      )}
    </div>
  )
}
