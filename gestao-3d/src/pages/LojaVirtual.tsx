import { useEffect, useRef, useState } from 'react'
import { useDB, salvar } from '../store'
import { useConta } from '../conta'
import { SITE_PRODUTO_VAZIO } from '../calc'
import { apagarFoto, enviarFoto } from '../fotos'
import { ativarPush, desativarPush, precisaInstalarNoIOS, situacaoPush } from '../push'
import type { ConfigSite, Produto, SiteProduto } from '../types'
import { Cabecalho, Campo, Modal, Num, R$, Vazio } from '../ui'
import Ajuda from '../Ajuda'

/** endereço do site de cada loja (por enquanto, um site publicado por loja) */
const SITES: Record<string, string> = { duex3d: 'https://duex3d.vercel.app' }

export default function LojaVirtual() {
  const { db, update, modo } = useDB()
  const conta = useConta()
  const [editando, setEditando] = useState<Produto | null>(null)
  const [copiado, setCopiado] = useState(false)
  const nuvem = modo.tipo === 'nuvem' ? modo : null
  const loja = nuvem ? conta.lojas.find((l) => l.id === nuvem.lojaId) : undefined
  const url = loja?.slug ? SITES[loja.slug] : undefined
  const s = db.config.site
  const setSite = (c: Partial<ConfigSite>) => update((d) => ({ ...d, config: { ...d.config, site: { ...d.config.site, ...c } } }))
  const publicados = db.produtos.filter((p) => p.site.publicado)
  const setProdSite = (p: Produto, c: Partial<SiteProduto>) => update((d) => salvar(d, 'produtos', { ...p, site: { ...p.site, ...c } }))

  if (!nuvem)
    return (
      <>
        <Cabecalho titulo="Loja virtual" sub="Seu site de vendas, ligado ao sistema" />
        <Vazio titulo="Precisa da conta na nuvem" texto="O site lê os produtos e envia os pedidos pela nuvem. Entre com sua conta em Ajustes para usar a loja virtual." acao={<a className="btn primario" href="#config">Ir para Ajustes</a>} />
      </>
    )

  return (
    <>
      <Cabecalho titulo="Loja virtual" sub="O que aparece no seu site e como você é avisado dos pedidos">
        {url && <a className="btn primario" href={url} target="_blank" rel="noreferrer">Abrir o site ↗</a>}
      </Cabecalho>
      <Ajuda pagina="loja" />

      <section className="cartao destaque-nuvem">
        <h3>Seu site</h3>
        {url ? (
          <>
            <div className="link-site">
              <code>{url}</code>
              <button className="btn mini" onClick={() => { navigator.clipboard?.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000) }}>{copiado ? 'Copiado ✓' : 'Copiar link'}</button>
            </div>
            <p className="nota">
              {publicados.length === 0
                ? 'Nenhum produto publicado ainda: o site mostra o catálogo vazio. Publique produtos abaixo.'
                : `${publicados.length} produto${publicados.length === 1 ? '' : 's'} no site. Mudanças aparecem no site na hora.`}
              {!s.whatsapp && ' ⚠️ Coloque o WhatsApp da loja abaixo para os pedidos chegarem até você.'}
            </p>
            <p className="nota">📱 Você também pode cuidar da loja pelo próprio site, em <b>{url}/admin</b> (pedidos, catálogo, configurações e avisos no celular), com a senha do admin.</p>
          </>
        ) : (
          <p className="nota">O site ainda não foi criado para esta loja.</p>
        )}
      </section>

      <Notificacoes lojaId={nuvem.lojaId} />

      <section className="cartao">
        <h3>Informações do site</h3>
        <div className="form-grade">
          <Campo label="WhatsApp que recebe os pedidos *" dica="Com DDD. Ex.: (88) 99999-1234"><input value={s.whatsapp} onChange={(e) => setSite({ whatsapp: e.target.value })} inputMode="tel" placeholder="(88) 99999-1234" /></Campo>
          <Campo label="Instagram" dica="Ex.: @duex3d"><input value={s.instagram} onChange={(e) => setSite({ instagram: e.target.value })} placeholder="@sualoja" /></Campo>
          <Campo label="Cidade" dica="Aparece no rodapé e nas dúvidas"><input value={s.cidade} onChange={(e) => setSite({ cidade: e.target.value })} placeholder="Sobral - CE" /></Campo>
          <Campo label="Prazo de produção padrão" dica="Usado quando o produto não tem prazo próprio"><input value={s.prazoPadrao} onChange={(e) => setSite({ prazoPadrao: e.target.value })} placeholder="3 a 5 dias úteis" /></Campo>
          <Campo label="Título principal do site" largo dica="Deixe vazio para usar o texto padrão"><input value={s.titulo} onChange={(e) => setSite({ titulo: e.target.value })} placeholder="Ideias que saem da impressora." /></Campo>
          <Campo label="Frase abaixo do título" largo><input value={s.subtitulo} onChange={(e) => setSite({ subtitulo: e.target.value })} placeholder="Peças em 3D feitas camada por camada, nas cores que você escolher." /></Campo>
          <Campo label="Sobre a loja" largo dica="Quem vocês são, como trabalham. Aparece na seção 'Sobre'"><textarea rows={3} value={s.sobre} onChange={(e) => setSite({ sobre: e.target.value })} /></Campo>
          <Campo label="Entrega" largo dica="Como o cliente recebe. Ex.: retirada no centro ou envio pelos Correios"><input value={s.entrega} onChange={(e) => setSite({ entrega: e.target.value })} placeholder="Retirada em Sobral ou envio para todo o Brasil" /></Campo>
          <Campo label="Formas de pagamento" largo><input value={s.pagamento} onChange={(e) => setSite({ pagamento: e.target.value })} placeholder="Pix, cartão de crédito e débito" /></Campo>
          <Campo label="Faixa de aviso no topo (opcional)" largo dica="Promoção, frete grátis, recesso… Deixe vazio para não mostrar"><input value={s.aviso} onChange={(e) => setSite({ aviso: e.target.value })} placeholder="🎄 Encomendas de Natal até 15/12" /></Campo>
        </div>
      </section>

      <section className="cartao sem-pad">
        <div className="sub-cab" style={{ padding: '16px 16px 0' }}>
          <div>
            <h3 style={{ margin: 0 }}>Produtos no site</h3>
            <small className="mudo">"Topo do site": os produtos que aparecem na abertura animada do site ({db.produtos.filter((p) => p.site.publicado && p.site.destaque && p.site.fotos.length).length} de 6 escolhidos). Precisam ter foto.</small>
          </div>
          <a className="btn" href="#produtos">+ Cadastrar produto</a>
        </div>
        {db.produtos.length === 0 ? (
          <p className="nota" style={{ padding: '0 16px 16px' }}>Cadastre seus produtos em Produtos. Depois volte aqui para colocar fotos, descrição e publicar.</p>
        ) : (
          <div className="rolagem">
            <table className="tabela">
              <thead><tr><th>Produto</th><th className="n">Preço no site</th><th>No site</th><th title="Aparece no topo do site (até 6)">Topo do site</th><th /></tr></thead>
              <tbody>
                {[...db.produtos].sort((a, b) => Number(b.site.publicado) - Number(a.site.publicado) || a.nome.localeCompare(b.nome)).map((p) => {
                  const promo = p.site.precoPromo > 0 && p.site.precoPromo < p.preco
                  const falta = !p.site.fotos.length ? 'sem foto' : !p.site.descricao ? 'sem descrição' : ''
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="prod-linha">
                          {p.site.fotos[0] ? <img src={p.site.fotos[0]} alt="" loading="lazy" /> : <span className="sem-foto">sem foto</span>}
                          <div><strong>{p.nome}</strong>{falta && <small className="bloco ruim">{falta}</small>}</div>
                        </div>
                      </td>
                      <td className="n">{promo ? <><s className="mudo">{R$(p.preco)}</s> <b>{R$(p.site.precoPromo)}</b></> : R$(p.preco)}</td>
                      <td><label className="switch"><input type="checkbox" checked={p.site.publicado} onChange={(e) => setProdSite(p, { publicado: e.target.checked })} /><span>{p.site.publicado ? 'Publicado' : 'Oculto'}</span></label></td>
                      <td><label className="switch"><input type="checkbox" checked={p.site.destaque} onChange={(e) => setProdSite(p, { destaque: e.target.checked })} /><span>{p.site.destaque ? '★' : '—'}</span></label></td>
                      <td className="n"><button className="btn mini primario" onClick={() => setEditando(p)}>Fotos e descrição</button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editando && (
        <FormVitrine
          lojaId={nuvem.lojaId}
          inicial={editando}
          onClose={() => setEditando(null)}
          onSalvar={(site) => { update((d) => salvar(d, 'produtos', { ...(d.produtos.find((x) => x.id === editando.id) ?? editando), site })); setEditando(null) }}
        />
      )}
    </>
  )
}

function Notificacoes({ lojaId }: { lojaId: string }) {
  const { db, update } = useDB()
  const [st, setSt] = useState<'carregando' | 'ativo' | 'inativo' | 'bloqueado' | 'sem-suporte'>('carregando')
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { situacaoPush(lojaId).then(setSt).catch(() => setSt('inativo')) }, [lojaId])
  const ios = precisaInstalarNoIOS()

  const ativar = async () => {
    setOcupado(true)
    setMsg(null)
    try {
      await ativarPush(lojaId)
      setSt('ativo')
      setMsg({ tipo: 'ok', texto: 'Pronto! Este aparelho vai receber uma notificação a cada pedido novo do site.' })
    } catch (e) {
      setMsg({ tipo: 'erro', texto: (e as Error).message })
      situacaoPush(lojaId).then(setSt).catch(() => {})
    }
    setOcupado(false)
  }

  return (
    <section className="cartao">
      <h3>Como você é avisado de um pedido</h3>
      <ul className="avisos-lista">
        <li><span className="etiqueta bom">Sempre</span> O pedido aparece em <a href="#vendas">Vendas</a> como "Orçamento" com o selo 🛒 Site, e em todos os aparelhos logados.</li>
        <li><span className="etiqueta bom">Sempre</span> O cliente é levado ao WhatsApp para enviar o pedido para o número da loja.</li>
        <li>
          <span className={'etiqueta ' + (st === 'ativo' ? 'bom' : 'aviso')}>{st === 'ativo' ? 'Ativo' : 'Desligado'}</span> Notificação neste aparelho (aparece na tela do celular, mesmo com o app fechado).
          <div className="linha-botoes" style={{ marginTop: 8 }}>
            {st === 'ativo' ? (
              <button className="btn" onClick={async () => { await desativarPush(); setSt('inativo') }}>Desligar neste aparelho</button>
            ) : st === 'sem-suporte' || (ios && st !== 'bloqueado') ? null : (
              <button className="btn primario" disabled={ocupado || st === 'carregando'} onClick={ativar}>🔔 Ativar notificações neste aparelho</button>
            )}
          </div>
          {ios && st !== 'ativo' && <p className="nota">No iPhone: primeiro adicione o sistema à Tela de Início (Compartilhar → Adicionar à Tela de Início), abra por esse ícone e volte aqui para ativar.</p>}
          {st === 'sem-suporte' && !ios && <p className="nota">Este navegador não aceita notificações. Use o Chrome no Android ou no computador.</p>}
          {st === 'bloqueado' && <p className="nota ruim">As notificações deste site estão bloqueadas. Libere nas configurações do navegador (cadeado ao lado do endereço → Notificações → Permitir) e recarregue.</p>}
          <p className="nota">Ative em cada celular ou computador que deve tocar quando chegar pedido.</p>
        </li>
        <li>
          <span className="etiqueta info">E-mail</span> Aviso por e-mail{db.config.site.emailNotificacao ? ` para ${db.config.site.emailNotificacao}` : ' para o e-mail do dono da loja'} (precisa de uma configuração única: veja abaixo).
          <div className="form-grade" style={{ marginTop: 8 }}>
            <Campo label="Enviar aviso para outro e-mail (opcional)"><input type="email" value={db.config.site.emailNotificacao} onChange={(e) => update((d) => ({ ...d, config: { ...d.config, site: { ...d.config.site, emailNotificacao: e.target.value.trim() } } }))} placeholder="deixe vazio para usar o seu" /></Campo>
          </div>
          <details className="ajuda">
            <summary>Como ligar o aviso por e-mail (5 minutos, grátis)</summary>
            <ol>
              <li>Crie uma conta grátis em <a href="https://resend.com/signup" target="_blank" rel="noreferrer">resend.com</a> com o mesmo e-mail que vai receber os avisos.</li>
              <li>No Resend, vá em <b>API Keys → Create API Key</b> e copie a chave (começa com <code>re_</code>).</li>
              <li>No <a href="https://supabase.com/dashboard/project/fivkekfnztaaexhvorgj/functions/secrets" target="_blank" rel="noreferrer">Supabase → Edge Functions → Secrets</a>, adicione um segredo com o nome <code>RESEND_API_KEY</code> e cole a chave.</li>
              <li>Pronto: o próximo pedido do site já chega por e-mail. Não envie a chave por mensagem para ninguém.</li>
            </ol>
          </details>
        </li>
      </ul>
      {msg && <p className={'msg ' + msg.tipo}>{msg.texto}</p>}
    </section>
  )
}

function FormVitrine({ lojaId, inicial, onClose, onSalvar }: { lojaId: string; inicial: Produto; onClose: () => void; onSalvar: (s: SiteProduto) => void }) {
  const { db } = useDB()
  const [s, setS] = useState<SiteProduto>({ ...SITE_PRODUTO_VAZIO, ...inicial.site })
  const [enviando, setEnviando] = useState(0)
  const [erro, setErro] = useState('')
  const arq = useRef<HTMLInputElement>(null)
  const set = (c: Partial<SiteProduto>) => setS((x) => ({ ...x, ...c }))
  const promoValida = s.precoPromo > 0 && s.precoPromo < inicial.preco

  const enviar = async (lista: FileList) => {
    setErro('')
    const arqs = [...lista].slice(0, 10 - s.fotos.length)
    setEnviando(arqs.length)
    for (const f of arqs) {
      try {
        const u = await enviarFoto(lojaId, inicial.id, f)
        setS((x) => ({ ...x, fotos: [...x.fotos, u] }))
      } catch (e) {
        setErro((e as Error).message)
      }
      setEnviando((n) => n - 1)
    }
    if (arq.current) arq.current.value = ''
  }
  const mover = (i: number, d: -1 | 1) => setS((x) => {
    const f = [...x.fotos]
    const j = i + d
    if (j < 0 || j >= f.length) return x
    ;[f[i], f[j]] = [f[j], f[i]]
    return { ...x, fotos: f }
  })
  const tirar = (u: string) => {
    set({ fotos: s.fotos.filter((x) => x !== u) })
    // só apaga do armazenamento fotos que não estavam salvas (as salvas são apagadas ao salvar)
    if (!inicial.site.fotos.includes(u)) apagarFoto(u).catch(() => {})
  }
  const salvarTudo = () => {
    for (const u of inicial.site.fotos) if (!s.fotos.includes(u)) apagarFoto(u).catch(() => {})
    onSalvar({ ...s, descricao: s.descricao.trim(), cores: s.cores.trim(), prazo: s.prazo.trim() })
  }
  const fechar = () => {
    for (const u of s.fotos) if (!inicial.site.fotos.includes(u)) apagarFoto(u).catch(() => {})
    onClose()
  }

  return (
    <Modal
      titulo={`No site: ${inicial.nome}`}
      onClose={fechar}
      rodape={<><span className="espaco" /><button className="btn" onClick={fechar}>Cancelar</button><button className="btn primario" disabled={enviando > 0} onClick={salvarTudo}>{enviando ? 'Enviando fotos…' : 'Salvar'}</button></>}
    >
      <label className="check" style={{ marginBottom: 8 }}><input type="checkbox" checked={s.publicado} onChange={(e) => set({ publicado: e.target.checked })} /> <b>Mostrar este produto no site</b></label>
      <label className="check" style={{ marginBottom: 12 }}><input type="checkbox" checked={s.destaque} onChange={(e) => set({ destaque: e.target.checked })} /> Destaque: aparece no topo do site, na abertura animada (até 6, pela ordem)</label>

      <h4 className="secao">Fotos <small className="mudo">(a primeira é a capa · até 10)</small></h4>
      <div className="fotos-grade">
        {s.fotos.map((u, i) => (
          <div key={u} className="foto-item">
            <img src={u} alt={`Foto ${i + 1}`} />
            {i === 0 && <span className="capa">Capa</span>}
            <div className="foto-acoes">
              <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Mover para a esquerda">◀</button>
              <button type="button" onClick={() => tirar(u)} aria-label="Remover foto">✕</button>
              <button type="button" onClick={() => mover(i, 1)} disabled={i === s.fotos.length - 1} aria-label="Mover para a direita">▶</button>
            </div>
          </div>
        ))}
        {Array.from({ length: enviando }).map((_, i) => <div key={'e' + i} className="foto-item carregando"><div className="girando" /></div>)}
        {s.fotos.length + enviando < 10 && (
          <button type="button" className="foto-item nova" onClick={() => arq.current?.click()}>+ Adicionar fotos</button>
        )}
      </div>
      <input ref={arq} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files?.length && enviar(e.target.files)} />
      <p className="nota">Dica: fotos quadradas, com fundo limpo e boa luz, vendem mais. As fotos são reduzidas automaticamente.</p>
      {erro && <p className="msg erro">{erro}</p>}

      <div className="form-grade" style={{ marginTop: 12 }}>
        <Campo label="Descrição" largo dica="Tamanho, material, para que serve, se é personalizável…">
          <textarea rows={4} value={s.descricao} onChange={(e) => set({ descricao: e.target.value })} placeholder={`Ex.: ${inicial.nome} impresso em PLA, 15 cm de altura. Ótimo para decorar estante e mesa.`} />
        </Campo>
        <Campo label="Preço de venda (R$)" dica="Mude em Produtos"><input value={R$(inicial.preco)} disabled /></Campo>
        <Campo label="Preço promocional (R$)" dica="0 = sem promoção. O site mostra o desconto"><Num value={s.precoPromo} onChange={(n) => set({ precoPromo: n })} /></Campo>
        <Campo label="Cores disponíveis" dica="Separadas por vírgula. O cliente escolhe uma"><input value={s.cores} onChange={(e) => set({ cores: e.target.value })} placeholder={db.filamentos.slice(0, 3).map((f) => f.cor).filter(Boolean).join(', ') || 'Preto, Branco, Vermelho'} /></Campo>
        <Campo label="Prazo de produção" dica={`Vazio = ${db.config.site.prazoPadrao || 'padrão da loja'}`}><input value={s.prazo} onChange={(e) => set({ prazo: e.target.value })} placeholder="3 dias úteis" /></Campo>
        <Campo label="Ordem no site" dica="Menor aparece primeiro"><Num value={s.ordem} min={-999} step="1" onChange={(n) => set({ ordem: n })} /></Campo>
      </div>
      {s.precoPromo > 0 && !promoValida && <p className="msg erro">O preço promocional precisa ser menor que o preço de venda ({R$(inicial.preco)}).</p>}
      {promoValida && <p className="nota bom">No site: <s>{R$(inicial.preco)}</s> por <b>{R$(s.precoPromo)}</b> ({Math.round((1 - s.precoPromo / inicial.preco) * 100)}% de desconto).</p>}
    </Modal>
  )
}
