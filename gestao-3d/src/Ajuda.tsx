import { useState, type ReactNode } from 'react'

type Texto = { resumo: string; passos?: string[]; itens?: [string, string][]; dica?: string }

/** explicação de cada tela: o que é, como usar e o que significa cada item */
export const AJUDAS: Record<string, Texto> = {
  painel: {
    resumo: 'O resumo do mês: quanto entrou, quanto saiu e quanto sobrou de lucro de verdade.',
    itens: [
      ['Faturamento', 'Tudo o que você vendeu no mês (pedidos em produção, prontos e entregues). Orçamentos e cancelados não contam.'],
      ['Custo das peças', 'Quanto custou produzir o que foi vendido: filamento, energia, desgaste da impressora, falhas, mão de obra e embalagens.'],
      ['Despesas do mês', 'Contas fixas e gastos do mês (luz, internet, anúncios…). Compras de filamento e embalagem não entram aqui: são estoque.'],
      ['Lucro líquido', 'O que sobrou de verdade: faturamento − custo das peças − taxas − imposto − envio − despesas do mês.'],
      ['De onde vem e para onde vai', 'A conta completa, linha por linha, de como se chega ao lucro.'],
      ['Saldo de caixa', 'Dinheiro que realmente entrou (vendas pagas) menos tudo que saiu, incluindo compras de estoque.'],
      ['Atenção', 'Pedidos a receber, pedidos na fila, atrasados, estoque baixo e manutenções vencidas.'],
    ],
    dica: 'Use o seletor de mês no canto para ver meses anteriores.',
  },
  vendas: {
    resumo: 'Todos os pedidos e orçamentos. Cada pedido calcula sozinho o custo e o lucro.',
    passos: [
      'Clique em "+ Nova venda" e escreva o nome do cliente (quem já comprou aparece para escolher).',
      'Adicione os produtos do catálogo ou uma "peça personalizada" (para encomendas únicas).',
      'Escolha o canal (Pix, Shopee…): a taxa entra sozinha. Informe frete e prazo se tiver.',
      'Use os botões 💬 para mandar o orçamento, avisar que ficou pronto ou lembrar do pagamento no WhatsApp.',
      'Mude o status conforme o pedido anda e marque "Pago" quando receber.',
    ],
    itens: [
      ['Status', 'Orçamento (ainda não fechou) → Em produção → Pronto → Entregue. Só a partir de "Em produção" conta como venda e baixa o estoque.'],
      ['⚙ no item', 'Abre os detalhes de produção da peça (filamentos, tempo, embalagem). Mude se esta encomenda for diferente do padrão.'],
      ['Custo e taxa ficam guardados', 'Se você mudar preços depois, os pedidos antigos não mudam.'],
    ],
  },
  producao: {
    resumo: 'O dia a dia da oficina: o que imprimir, o que deu errado e quando cuidar das impressoras.',
    itens: [
      ['Fila de produção', 'Os pedidos em colunas, do orçamento até a entrega. Clique no botão do cartão para passar para a próxima etapa. Os mais urgentes (prazo mais perto) ficam em cima.'],
      ['Tempo na fila', 'Quantas horas de impressão ainda faltam em cada impressora e quando terminaria, se rodasse sem parar.'],
      ['Falhas', 'Registre impressões que deram errado. O filamento perdido sai do estoque e o sistema calcula sua taxa de falha real para você ajustar os preços.'],
      ['Manutenção', 'Horas impressas por impressora e aviso quando chega a hora de limpar, lubrificar ou trocar peças.'],
    ],
  },
  calculadora: {
    resumo: 'Calcule quanto custa fazer uma peça e por quanto vender, sem precisar cadastrar nada. Ideal para orçamentos rápidos.',
    passos: [
      'Envie o arquivo do fatiador (G-code ou 3MF fatiado) para preencher peso e tempo, ou digite à mão.',
      'Escolha os filamentos (pode ter várias cores), a impressora, a embalagem e o tempo de acabamento.',
      'Veja o custo detalhado e o preço sugerido para cada canal de venda. Clique em "Usar" para testar.',
      'A barra "Para onde vai o preço" mostra quanto é custo, taxa, imposto e lucro.',
      'Gostou? Salve como produto do catálogo.',
    ],
    itens: [
      ['Energia', 'Horas × consumo da impressora (W) × preço do kWh.'],
      ['Desgaste da impressora', 'Horas × custo por hora (valor pago ÷ vida útil + manutenção).'],
      ['Perdas / falhas', 'Uma porcentagem para cobrir impressões que dão errado. Ajuste em Ajustes ou use a taxa real em Produção → Falhas.'],
      ['Lucro desejado', 'Quanto do preço final você quer que sobre limpo, depois de custo, taxa e imposto.'],
    ],
  },
  clientes: {
    resumo: 'A lista de clientes se monta sozinha a partir das vendas: quem compra mais, quem deve e quem sumiu.',
    itens: [
      ['Total gasto e lucro gerado', 'Soma de todos os pedidos do cliente (sem orçamentos e cancelados).'],
      ['A receber', 'Pedidos do cliente ainda não pagos.'],
      ['Contato', 'Se for telefone ou @instagram, vira link para abrir a conversa.'],
      ['Clientes sumidos', 'Quem comprou mais de uma vez e não volta há mais de 60 dias: vale mandar uma novidade.'],
    ],
    dica: 'Clique no cliente para ver todos os pedidos dele.',
  },
  produtos: {
    resumo: 'Seu catálogo. Cada produto guarda como é feito (filamento, tempo, embalagem) e calcula o custo e o preço sugerido.',
    passos: [
      'Clique em "+ Novo produto" e dê um nome.',
      'Envie o arquivo do fatiador ou preencha peso e tempo à mão.',
      'Escolha a embalagem e os insumos (caixa, ímã…) e o tempo de acabamento.',
      'Escolha o preço pelos sugeridos ou digite o seu, e veja o lucro por unidade.',
    ],
    dica: 'Quando vender, é só escolher o produto no pedido: tudo vem preenchido.',
  },
  estoque: {
    resumo: 'Tudo o que você usa para produzir: filamentos, embalagens e insumos. O estoque desce sozinho a cada venda.',
    itens: [
      ['Filamentos', 'Cada filamento (material, cor e marca) com preço por kg e quanto tem. Use "+ Registrar compra" quando comprar rolos: o estoque sobe e o preço por kg atualiza.'],
      ['Embalagens e insumos', 'Caixas, saquinhos, ímãs, argolas, tintas… com preço por unidade. Diga em cada produto quanto ele usa.'],
      ['Consumo e gastos', 'Quanto de cada material foi usado (em gramas, unidades e reais) e quanto foi gasto comprando, por mês ou desde o começo.'],
      ['Estoque baixo', 'Defina o mínimo de cada item e o sistema avisa no Painel quando estiver acabando.'],
    ],
    dica: 'Pesou o rolo e o número está diferente? Edite o filamento e corrija o "estoque atual".',
  },
  despesas: {
    resumo: 'Tudo o que sai do caixa e não é produção: luz, internet, aluguel, anúncios, impostos fixos…',
    itens: [
      ['Despesas do mês', 'Reduzem o lucro líquido do mês.'],
      ['Compras de estoque', 'Filamento e embalagem são lançados em Estoque. Aparecem aqui, mas não reduzem o lucro do mês, porque o custo deles já entra em cada peça vendida.'],
      ['MEI', 'Lance o DAS mensal aqui na categoria "Impostos".'],
    ],
  },
  investimentos: {
    resumo: 'Quanto foi investido para montar a loja e em quanto tempo esse dinheiro volta.',
    itens: [
      ['Total investido', 'Impressoras (valor pago, informado em Ajustes) + ferramentas, móveis, estoque inicial e o que mais você registrar aqui.'],
      ['Lucro acumulado', 'Soma do lucro líquido de todos os meses.'],
      ['Previsão para se pagar', 'Quanto falta ÷ média de lucro dos últimos 3 meses.'],
      ['Por que não é despesa?', 'Investimento é algo que dura anos. O desgaste da impressora já entra aos poucos no custo de cada peça.'],
    ],
  },
  loja: {
    resumo: 'Seu site de vendas. Aqui você escolhe o que aparece nele e como quer ser avisado quando alguém fizer um pedido.',
    passos: [
      'Preencha o WhatsApp da loja em "Informações do site": é para ele que o cliente manda o pedido.',
      'Em "Produtos no site", clique em "Fotos e descrição" de cada produto: adicione fotos, descrição, cores e, se quiser, um preço promocional.',
      'Marque "Publicado" para o produto aparecer no site.',
      'Marque "Topo do site" nos produtos que você quer na abertura animada do site (até 6, com foto). A ordem segue o campo "Ordem no site".',
      'Toque em "Ativar notificações" em cada celular que deve tocar quando chegar pedido.',
    ],
    itens: [
      ['Como o pedido chega', 'O cliente escolhe os produtos e finaliza no site. O pedido entra em Vendas como "Orçamento" (selo 🛒 Site), você recebe a notificação e o cliente é levado ao seu WhatsApp com o pedido escrito.'],
      ['Preço e custo', 'O site usa o preço do produto (ou o promocional). O custo nunca aparece no site.'],
      ['Promoção', 'Coloque um preço promocional menor que o preço normal: o site mostra o valor antigo riscado e a porcentagem de desconto.'],
      ['Depois do pedido', 'Combine frete, pagamento e prazo pelo WhatsApp. Quando o cliente confirmar, mude o pedido para "Em produção".'],
    ],
  },
  config: {
    resumo: 'Os números que o sistema usa em todas as contas. Preencha uma vez e ajuste quando algo mudar.',
    itens: [
      ['Preço da energia (kWh)', 'Pegue a conta de luz: valor total ÷ kWh consumidos. Fica entre R$ 0,80 e R$ 1,20 na maioria das cidades.'],
      ['Sua hora de trabalho', 'Quanto vale sua hora para acabamento, pintura e montagem.'],
      ['Taxa de falha', 'Porcentagem de impressões perdidas. Comece com 10% e depois use a taxa real (Produção → Falhas).'],
      ['Imposto', 'Simples Nacional: a alíquota do seu anexo (ex.: 6%). MEI: deixe 0 e lance o DAS em Despesas.'],
      ['Impressoras', 'Valor pago, vida útil e manutenção geram o custo por hora. Também definem o aviso de manutenção.'],
      ['Canais de venda', 'Taxas de cada lugar onde você vende (Shopee, Mercado Livre, maquininha…).'],
      ['Equipe', 'Dê acesso a quem trabalha com você. Todos veem os mesmos dados em tempo real.'],
    ],
  },
}

const lerFechado = (p: string) => {
  try { return localStorage.getItem('g3d:ajuda:' + p) === '0' } catch { return false }
}

export default function Ajuda({ pagina, children }: { pagina: string; children?: ReactNode }) {
  const t = AJUDAS[pagina]
  const [aberta, setAberta] = useState(() => !lerFechado(pagina))
  if (!t) return null
  const alternar = () => {
    setAberta(!aberta)
    try { localStorage.setItem('g3d:ajuda:' + pagina, aberta ? '0' : '1') } catch { /* ignora */ }
  }
  return (
    <div className={'ajuda-tela' + (aberta ? ' aberta' : '')}>
      <button className="ajuda-cab" onClick={alternar} aria-expanded={aberta}>
        <span className="ajuda-icone" aria-hidden>?</span>
        <span>{aberta ? 'Como funciona esta tela' : 'Como funciona esta tela?'}</span>
        <span className="ajuda-seta" aria-hidden>{aberta ? '▴' : '▾'}</span>
      </button>
      {aberta && (
        <div className="ajuda-corpo">
          <p className="ajuda-resumo">{t.resumo}</p>
          {t.passos && (
            <>
              <strong>Passo a passo</strong>
              <ol>{t.passos.map((p) => <li key={p}>{p}</li>)}</ol>
            </>
          )}
          {t.itens && (
            <dl>
              {t.itens.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
          {t.dica && <p className="ajuda-dica">💡 {t.dica}</p>}
          {children}
          <button className="link" onClick={alternar}>Entendi, esconder</button>
        </div>
      )}
    </div>
  )
}
