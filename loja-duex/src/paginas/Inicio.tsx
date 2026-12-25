import { useEffect, useState } from 'react'
import { useVitrine } from '../App'
import { CardProduto, Foto, Icone, Preco } from '../componentes'
import Nome3D from '../Nome3D'
import { linkProduto, linkWhats, numeroWhats } from '../api'
import { LOGO_BICO, LOGO_DUEX, LOGO_STORE } from '../logos'

const CORES = [['Dourado', '#e9a820'], ['Branco', '#f1eee6'], ['Vermelho', '#c8232c'], ['Azul', '#2b66dd'], ['Rosa', '#ef6fa6'], ['Verde', '#2f9250']] as const

export default function Inicio() {
  const { vitrine, carregando, erro, recarregar } = useVitrine()
  const s = vitrine?.loja.site ?? {}
  const produtos = vitrine?.produtos ?? []
  const vitrineInicio = [...produtos].sort((a, b) => Number(b.destaque) - Number(a.destaque) || a.ordem - b.ordem).slice(0, 8)
  useEffect(() => { document.title = 'Duex 3D Store | Peças em impressão 3D' }, [])

  return (
    <>
      <section className="abertura">
        <div className="impressao" role="img" aria-label="Duex 3D Store">
          <img className="imp-duex" src={LOGO_DUEX} alt="" width="1200" height="660" fetchPriority="high" />
          <img className="imp-store" src={LOGO_STORE} alt="" width="1200" height="660" />
          <div className="imp-sobe"><img className="imp-bico" src={LOGO_BICO} alt="" width="1200" height="660" /></div>
        </div>
        <div className="abertura-texto">
          <h1>{s.titulo?.trim() || 'Sua ideia, impressa em 3D'}</h1>
          <p>{s.subtitulo?.trim() || 'Miniaturas, presentes e peças com o seu nome, feitas sob encomenda.'}</p>
          <div className="acoes">
            <a href="/catalogo" className="btn ouro">Ver catálogo</a>
            <a href="/personalizar" className="btn linha">Personalizar uma peça</a>
          </div>
        </div>
      </section>

      <section className="secao">
        {carregando && !vitrine ? (
          <div className="grade" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="esqueleto" />)}</div>
        ) : !vitrine ? (
          <div className="vazio"><h2>Não deu para carregar os produtos</h2><p>{erro}</p><button className="btn linha" onClick={recarregar}>Tentar de novo</button></div>
        ) : vitrineInicio.length === 0 ? (
          <div className="vazio"><h2>O catálogo está sendo montado</h2><p>Enquanto isso, conte o que você quer imprimir.</p><a className="btn ouro" href="/personalizar">Personalizar uma peça</a></div>
        ) : vitrineInicio.length === 1 ? (
          <a className="peca-unica" href={linkProduto(vitrineInicio[0])}>
            <Foto src={vitrineInicio[0].fotos[0]} alt={vitrineInicio[0].nome} />
            <div>
              <h2>{vitrineInicio[0].nome}</h2>
              {vitrineInicio[0].descricao && <p>{vitrineInicio[0].descricao.split('\n')[0].slice(0, 180)}</p>}
              <Preco p={vitrineInicio[0]} />
              <span className="btn linha">Ver detalhes</span>
            </div>
          </a>
        ) : (
          <>
            <div className="secao-cab"><h2>Direto da impressora</h2><a href="/catalogo">Ver catálogo completo</a></div>
            <div className="grade">{vitrineInicio.map((p) => <CardProduto key={p.id} p={p} />)}</div>
          </>
        )}
      </section>

      <ProvaDoNome />

      <section className="secao como">
        <h2>Como o pedido anda</h2>
        <ol>
          <li><h3>Você escolhe</h3><p>Uma peça do catálogo ou uma ideia sua, com cor, tamanho e nome.</p></li>
          <li><h3>A gente confirma</h3><p>Pelo WhatsApp: valor final, prazo, pagamento e entrega.</p></li>
          <li><h3>A impressora trabalha</h3><p>{s.prazoPadrao ? `Produção em ${s.prazoPadrao}, camada por camada.` : 'Sua peça é feita camada por camada.'}</p></li>
          <li><h3>Você recebe</h3><p>{s.entrega?.trim() || 'Retire com a gente ou combine a entrega.'}</p></li>
        </ol>
      </section>

      {s.sobre?.trim() && <section className="secao sobre"><h2>Quem faz</h2><p>{s.sobre}</p></section>}

      <section className="secao duvidas">
        <div>
          <h2>Dúvidas comuns</h2>
          {numeroWhats(s.whatsapp) && <a className="btn linha" href={linkWhats(s.whatsapp, 'Olá! Tenho uma dúvida:')} target="_blank" rel="noreferrer">{Icone.whats} Perguntar no WhatsApp</a>}
        </div>
        <div className="faq">
          {[
            ['Posso escolher a cor?', 'Pode. Quando a peça tem opções, você escolhe na página dela. Se quiser outra cor, escreva nas observações e confirmamos o que temos.'],
            ['Quanto tempo demora?', s.prazoPadrao ? `Em geral, ${s.prazoPadrao}. Peças grandes ou com muitos detalhes podem levar mais, e avisamos antes de começar.` : 'Depende do tamanho da peça e da fila. O prazo é confirmado no WhatsApp antes de começar.'],
            ['Como eu pago?', s.pagamento ? `${s.pagamento}. Combinamos tudo pelo WhatsApp depois do pedido.` : 'Você não paga nada no site. Combinamos a forma de pagamento pelo WhatsApp depois do pedido.'],
            ['Vocês fazem a partir de uma foto?', 'Mande a foto ou o desenho pelo WhatsApp. Olhamos se dá para virar peça e respondemos com o valor.'],
          ].map(([p, r]) => <details key={p}><summary>{p}{Icone.mais}</summary><p>{r}</p></details>)}
        </div>
      </section>
    </>
  )
}

/** experimente o nome na peça sem sair da página inicial */
function ProvaDoNome() {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(0)
  return (
    <section className="prova">
      <div className="prova-texto">
        <h2>Escreva um nome e veja virar peça</h2>
        <p>Placa de mesa, chaveiro, topo de bolo, nome para acompanhar a miniatura.</p>
        <label className="campo"><span>Nome ou frase curta</span><input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={16} placeholder="Digite aqui" autoComplete="off" /></label>
        <div className="tons" role="radiogroup" aria-label="Cor da prévia">
          {CORES.map(([n, c], i) => <button key={n} role="radio" aria-checked={cor === i} aria-label={n} title={n} style={{ background: c }} onClick={() => setCor(i)} />)}
        </div>
        <a className="btn preto" href={`/personalizar${nome.trim() ? `?texto=${encodeURIComponent(nome.trim())}&cor=${CORES[cor][0]}` : `?cor=${CORES[cor][0]}`}`}>Quero essa peça</a>
      </div>
      <Nome3D texto={nome || 'Duex'} cor={CORES[cor][1]} letra="cursiva" />
    </section>
  )
}
