import { useDB } from '../store'
import { AJUDAS } from '../Ajuda'
import { Cabecalho } from '../ui'

const TELAS: [string, string][] = [
  ['painel', 'Painel'], ['vendas', 'Vendas'], ['producao', 'Produção'], ['calculadora', 'Calculadora'], ['clientes', 'Clientes'],
  ['produtos', 'Produtos'], ['estoque', 'Estoque'], ['despesas', 'Despesas'], ['investimentos', 'Investimentos'], ['config', 'Ajustes'],
]

export default function Guia() {
  const { db, modo } = useDB()
  const passos = [
    { feito: db.config.kwhPreco !== 0.95 || db.config.impostoPct > 0, titulo: 'Configure energia, imposto e sua hora de trabalho', texto: 'Ajustes → Loja e custos de produção. Pegue o preço do kWh na sua conta de luz.', link: '#config' },
    { feito: db.impressoras.length > 0, titulo: 'Cadastre suas impressoras', texto: 'Ajustes → Impressoras: valor pago, vida útil e consumo. O sistema calcula o custo por hora.', link: '#config' },
    { feito: db.filamentos.length > 0, titulo: 'Cadastre seus filamentos', texto: 'Estoque → Filamentos: material, cor, marca, preço por kg e quanto tem.', link: '#estoque' },
    { feito: db.insumos.length > 0, titulo: 'Cadastre embalagens e insumos', texto: 'Estoque → Embalagens e insumos: caixas, saquinhos, ímãs, argolas…', link: '#estoque' },
    { feito: db.produtos.length > 0, titulo: 'Cadastre seus produtos', texto: 'Produtos → + Novo produto. Envie o arquivo do fatiador para preencher peso e tempo.', link: '#produtos' },
    { feito: db.investimentos.length > 0 || db.impressoras.some((i) => i.valorPago > 0), titulo: 'Registre o que investiu na loja', texto: 'Investimentos: ferramentas, móveis, estoque inicial. As impressoras entram sozinhas.', link: '#investimentos' },
    { feito: db.vendas.length > 0, titulo: 'Registre sua primeira venda', texto: 'Vendas → + Nova venda. A partir daí o Painel mostra seu lucro.', link: '#vendas' },
    { feito: db.produtos.some((p) => p.site.publicado) && !!db.config.site.whatsapp, titulo: 'Publique produtos no seu site', texto: 'Loja virtual: coloque o WhatsApp da loja, fotos e descrição, e marque "Publicado".', link: '#loja' },
    { feito: modo.tipo === 'nuvem', titulo: 'Salve na nuvem e instale no celular', texto: 'Com conta, os dados sincronizam entre aparelhos. No celular, "Adicionar à tela inicial".', link: '#config' },
  ]
  const feitos = passos.filter((p) => p.feito).length

  return (
    <>
      <Cabecalho titulo="Guia" sub="Como usar o sistema, passo a passo" />
      <section className="cartao">
        <h3>Primeiros passos <small className="mudo">({feitos} de {passos.length})</small></h3>
        <div className="meta-trilho" style={{ marginBottom: 14 }}><span style={{ width: `${(feitos / passos.length) * 100}%` }} /></div>
        <ol className="checklist">
          {passos.map((p) => (
            <li key={p.titulo} className={p.feito ? 'feito' : ''}>
              <span className="check-marca" aria-hidden>{p.feito ? '✓' : ''}</span>
              <div>
                <a href={p.link}><strong>{p.titulo}</strong></a>
                <small className="bloco mudo">{p.texto}</small>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="cartao">
        <h3>Como o sistema calcula o lucro</h3>
        <div className="fluxo">
          <div><b>Preço de venda</b><small>o que o cliente paga</small></div>
          <span>−</span>
          <div><b>Custo da peça</b><small>filamento, energia, desgaste, falhas, mão de obra, embalagem</small></div>
          <span>−</span>
          <div><b>Taxas e imposto</b><small>Shopee, maquininha, Simples…</small></div>
          <span>=</span>
          <div className="destaque"><b>Lucro da venda</b><small>e no fim do mês: − despesas = lucro líquido</small></div>
        </div>
        <p className="nota">Compras de filamento e embalagem são <strong>estoque</strong>: o custo entra peça por peça quando você vende. Impressoras e ferramentas são <strong>investimento</strong>: o desgaste entra aos poucos no custo por hora. Por isso nenhum deles "derruba" o lucro do mês em que foi comprado.</p>
      </section>

      <section className="cartao">
        <h3>Cada tela, explicada</h3>
        <div className="guia-telas">
          {TELAS.map(([id, nome]) => {
            const t = AJUDAS[id]
            return (
              <details key={id} className="guia-tela">
                <summary><strong>{nome}</strong> <span className="mudo">{t.resumo}</span></summary>
                {t.passos && <ol>{t.passos.map((p) => <li key={p}>{p}</li>)}</ol>}
                {t.itens && <dl>{t.itens.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
                {t.dica && <p className="ajuda-dica">💡 {t.dica}</p>}
                <a className="btn mini" href={'#' + id}>Abrir {nome}</a>
              </details>
            )
          })}
        </div>
      </section>

      <section className="cartao">
        <h3>Perguntas frequentes</h3>
        <div className="guia-telas">
          {[
            ['Qual arquivo do fatiador eu envio?', 'O G-code (.gcode) que você manda para a impressora, ou o 3MF fatiado do Bambu Studio/OrcaSlicer (Arquivo → Exportar → 3MF fatiado). Arquivos STL/OBJ não servem: são só o modelo, sem peso e tempo.'],
            ['O estoque de filamento está diferente do real.', 'Pese o rolo (desconte uns 200–250 g do carretel vazio) e corrija em Estoque → Filamentos → Editar → Estoque atual.'],
            ['Vendi uma peça diferente do catálogo.', 'Na venda, use "+ Peça personalizada" e preencha peso, tempo e filamento só para ela.'],
            ['O cliente desistiu.', 'Mude o status para "Cancelado". A venda sai das contas e o filamento volta para o estoque.'],
            ['Como funciona o botão de WhatsApp?', 'Ele abre o WhatsApp (ou WhatsApp Business) no celular ou computador, com a mensagem pronta para o cliente. Se o contato tiver o telefone, já abre direto na conversa dele.'],
            ['Posso usar em mais de um celular?', 'Sim. Entre com a mesma conta. Para a equipe, adicione cada pessoa em Ajustes → Conta e equipe.'],
            ['E se eu ficar sem internet?', 'O sistema continua funcionando e salva no aparelho. Quando a internet voltar, ele envia tudo sozinho (veja o aviso no canto do menu).'],
          ].map(([p, r]) => (
            <details key={p} className="guia-tela"><summary><strong>{p}</strong></summary><p>{r}</p></details>
          ))}
        </div>
      </section>
    </>
  )
}
