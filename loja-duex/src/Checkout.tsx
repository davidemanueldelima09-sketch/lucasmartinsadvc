import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useVitrine } from './App'
import { useCarrinho } from './carrinho'
import { Foto, Icone } from './componentes'
import { brl, enviarPedido, linkProduto, linkWhats, numeroWhats, precoFinal, type DadosPedido, type RespostaPedido } from './api'

const CHAVE_CLIENTE = 'duex:cliente'

function mascaraTel(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function CarrinhoGaveta() {
  const { vitrine } = useVitrine()
  const { aberto, abrir, linhas, alterar, remover, limpar } = useCarrinho()
  const [etapa, setEtapa] = useState<'carrinho' | 'dados' | 'feito'>('carrinho')
  const [resultado, setResultado] = useState<RespostaPedido | null>(null)
  const [dadosEnviados, setDadosEnviados] = useState<DadosPedido | null>(null)
  const painel = useRef<HTMLDivElement>(null)
  const produtos = vitrine?.produtos ?? []
  const ls = linhas(produtos)
  const total = ls.reduce((s, l) => s + l.total, 0)
  const site = vitrine?.loja.site ?? {}

  useEffect(() => {
    if (!aberto) return
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && abrir(false)
    addEventListener('keydown', esc)
    painel.current?.focus()
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', esc) }
  }, [aberto, abrir])
  useEffect(() => { if (!aberto && etapa === 'feito') { setEtapa('carrinho'); setResultado(null) } }, [aberto, etapa])

  if (!aberto) return null

  const textoWhats = (r: RespostaPedido, d: DadosPedido) =>
    [
      `Olá! Acabei de fazer o pedido *#${r.numero}* no site da Duex 3D:`,
      '',
      ...r.itens.map((i) => `• ${i.qtd}× ${i.descricao} — ${brl(i.qtd * i.precoUnit)}`),
      '',
      `*Total: ${brl(r.total)}*`,
      '',
      `Nome: ${d.nome}`,
      d.entrega === 'entrega' ? `Entrega: ${d.endereco}` : 'Vou retirar',
      d.obs ? `Obs.: ${d.obs}` : '',
    ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n')

  return (
    <div className="gaveta-fundo" onMouseDown={(e) => e.target === e.currentTarget && abrir(false)}>
      <div className="gaveta" role="dialog" aria-modal="true" aria-label="Carrinho" tabIndex={-1} ref={painel}>
        <header className="gaveta-cab">
          <h2>{etapa === 'carrinho' ? 'Seu carrinho' : etapa === 'dados' ? 'Finalizar pedido' : 'Pedido recebido!'}</h2>
          <button className="btn-icone" onClick={() => abrir(false)} aria-label="Fechar">{Icone.fechar}</button>
        </header>

        {etapa === 'feito' && resultado && dadosEnviados ? (
          <div className="gaveta-corpo feito">
            <div className="feito-icone">{Icone.check}</div>
            <h3>Pedido #{resultado.numero} recebido</h3>
            <p className="mudo">Recebemos seu pedido de <b>{brl(resultado.total)}</b>. {numeroWhats(resultado.whatsapp) ? 'Agora envie pelo WhatsApp para combinarmos pagamento, entrega e prazo.' : 'Vamos chamar você no WhatsApp para combinar pagamento, entrega e prazo.'}</p>
            {numeroWhats(resultado.whatsapp) && (
              <a className="btn btn-whats grande" href={linkWhats(resultado.whatsapp, textoWhats(resultado, dadosEnviados))} target="_blank" rel="noreferrer">
                {Icone.whats} Enviar pedido no WhatsApp
              </a>
            )}
            <ul className="feito-itens">
              {resultado.itens.map((i, k) => <li key={k}><span>{i.qtd}× {i.descricao}</span><b>{brl(i.qtd * i.precoUnit)}</b></li>)}
            </ul>
            <button className="btn btn-sec" onClick={() => abrir(false)}>Continuar vendo a loja</button>
          </div>
        ) : ls.length === 0 ? (
          <div className="gaveta-corpo vazio">
            <div className="vazio-icone">{Icone.carrinho}</div>
            <p>Seu carrinho está vazio.</p>
            <a className="btn btn-sec" href="/#catalogo" onClick={() => abrir(false)}>Ver catálogo</a>
          </div>
        ) : etapa === 'carrinho' ? (
          <>
            <div className="gaveta-corpo">
              <ul className="itens-carrinho">
                {ls.map(({ idx, item, produto, total: t }) => (
                  <li key={idx}>
                    <a href={linkProduto(produto)} onClick={() => abrir(false)} className="ic-foto"><Foto src={produto.fotos[0]} alt={produto.nome} /></a>
                    <div className="ic-info">
                      <a href={linkProduto(produto)} onClick={() => abrir(false)} className="ic-nome">{produto.nome}</a>
                      {item.cor && <span className="mudo">Cor: {item.cor}</span>}
                      <span className="mudo">{brl(precoFinal(produto))} cada</span>
                      <div className="ic-acoes">
                        <div className="qtd">
                          <button onClick={() => (item.qtd > 1 ? alterar(idx, item.qtd - 1) : remover(idx))} aria-label="Diminuir">{item.qtd > 1 ? Icone.menos : Icone.lixo}</button>
                          <span aria-live="polite">{item.qtd}</span>
                          <button onClick={() => alterar(idx, item.qtd + 1)} aria-label="Aumentar">{Icone.mais}</button>
                        </div>
                        <b>{brl(t)}</b>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <button className="link-mudo" onClick={() => limpar()}>Esvaziar carrinho</button>
            </div>
            <footer className="gaveta-rodape">
              <div className="total"><span>Total dos produtos</span><strong>{brl(total)}</strong></div>
              <p className="mudo pequeno">Frete e forma de pagamento são combinados pelo WhatsApp depois do pedido.</p>
              <button className="btn btn-arco grande" onClick={() => setEtapa('dados')}>Finalizar pedido {Icone.seta}</button>
            </footer>
          </>
        ) : (
          <FormDados
            total={total}
            entregaInfo={site.entrega}
            onVoltar={() => setEtapa('carrinho')}
            onEnviar={async (d) => {
              const r = await enviarPedido(d, ls.map((l) => ({ produtoId: l.produto.id, qtd: l.item.qtd, cor: l.item.cor })))
              setResultado(r)
              setDadosEnviados(d)
              limpar()
              setEtapa('feito')
            }}
          />
        )}
      </div>
    </div>
  )
}

function FormDados({ total, entregaInfo, onVoltar, onEnviar }: { total: number; entregaInfo?: string; onVoltar: () => void; onEnviar: (d: DadosPedido) => Promise<void> }) {
  const [d, setD] = useState<DadosPedido>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE_CLIENTE) || 'null')
      if (s) return { nome: s.nome || '', whatsapp: s.whatsapp || '', entrega: s.entrega === 'entrega' ? 'entrega' : 'retirada', endereco: s.endereco || '', obs: '' }
    } catch { /* ignora */ }
    return { nome: '', whatsapp: '', entrega: 'retirada', endereco: '', obs: '' }
  })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (c: Partial<DadosPedido>) => setD((x) => ({ ...x, ...c }))

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setErro('')
    if (d.nome.trim().length < 2) return setErro('Informe seu nome.')
    const dig = d.whatsapp.replace(/\D/g, '')
    if (dig.length < 10) return setErro('Informe seu WhatsApp com DDD.')
    if (d.entrega === 'entrega' && d.endereco.trim().length < 5) return setErro('Informe o endereço de entrega.')
    setEnviando(true)
    try {
      try { localStorage.setItem(CHAVE_CLIENTE, JSON.stringify({ nome: d.nome, whatsapp: d.whatsapp, entrega: d.entrega, endereco: d.endereco })) } catch { /* ignora */ }
      await onEnviar({ ...d, nome: d.nome.trim(), endereco: d.endereco.trim(), obs: d.obs.trim() })
    } catch (er) {
      setErro((er as Error).message)
      setEnviando(false)
    }
  }

  return (
    <form className="form-pedido" onSubmit={enviar} noValidate>
      <div className="gaveta-corpo">
        <label className="campo"><span>Seu nome</span><input value={d.nome} onChange={(e) => set({ nome: e.target.value })} autoComplete="name" required maxLength={80} /></label>
        <label className="campo"><span>Seu WhatsApp</span><input value={d.whatsapp} onChange={(e) => set({ whatsapp: mascaraTel(e.target.value) })} inputMode="tel" autoComplete="tel-national" placeholder="(88) 99999-1234" required /></label>
        <fieldset className="campo">
          <legend>Como prefere receber?</legend>
          <div className="opcoes">
            <label className={d.entrega === 'retirada' ? 'ativa' : ''}><input type="radio" name="entrega" checked={d.entrega === 'retirada'} onChange={() => set({ entrega: 'retirada' })} /> Retirar</label>
            <label className={d.entrega === 'entrega' ? 'ativa' : ''}><input type="radio" name="entrega" checked={d.entrega === 'entrega'} onChange={() => set({ entrega: 'entrega' })} /> Receber em casa</label>
          </div>
          {entregaInfo && <small className="mudo">{entregaInfo}</small>}
        </fieldset>
        {d.entrega === 'entrega' && (
          <label className="campo"><span>Endereço de entrega</span><textarea rows={2} value={d.endereco} onChange={(e) => set({ endereco: e.target.value })} autoComplete="street-address" placeholder="Rua, número, bairro, cidade e CEP" maxLength={300} /></label>
        )}
        <label className="campo"><span>Observações <small className="mudo">(opcional)</small></span><textarea rows={3} value={d.obs} onChange={(e) => set({ obs: e.target.value })} placeholder="Nome para personalizar, tamanho, data que precisa…" maxLength={600} /></label>
        {erro && <p className="erro" role="alert">{erro}</p>}
      </div>
      <footer className="gaveta-rodape">
        <div className="total"><span>Total dos produtos</span><strong>{brl(total)}</strong></div>
        <button className="btn btn-arco grande" disabled={enviando}>{enviando ? 'Enviando pedido…' : <>Enviar pedido {Icone.seta}</>}</button>
        <button type="button" className="link-mudo" onClick={onVoltar} disabled={enviando}>← Voltar ao carrinho</button>
      </footer>
    </form>
  )
}
