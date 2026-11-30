import { useRef, useState } from 'react'
import { useDB, uid, salvar, remover, dbInicial, hoje } from '../store'
import { totaisVenda, STATUS } from '../calc'
import type { Canal, Config as Cfg, DB } from '../types'
import { Cabecalho, Campo, Num, R$, confirmar } from '../ui'

export default function Config() {
  const { db, update, substituir } = useDB()
  const [msg, setMsg] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)
  const set = (c: Partial<Cfg>) => update((d) => ({ ...d, config: { ...d.config, ...c } }))
  const setCanal = (c: Canal) => update((d) => salvar(d, 'canais', c))
  const c = db.config
  const custoLuzHora = (c.impressoraWatts / 1000) * c.kwhPreco

  const baixar = (nome: string, conteudo: string, tipo: string) => {
    const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
    const a = document.createElement('a')
    a.href = url
    a.download = nome
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportarCSV = () => {
    const linhas = [['Numero', 'Data', 'Cliente', 'Contato', 'Canal', 'Itens', 'Status', 'Pago', 'Total', 'Custo', 'Taxas', 'Envio', 'Lucro']]
    for (const v of db.vendas) {
      const t = totaisVenda(v)
      linhas.push([
        String(v.numero), v.data, v.cliente, v.contato, db.canais.find((k) => k.id === v.canalId)?.nome ?? '',
        v.itens.map((i) => `${i.qtd}x ${i.descricao}`).join(' | '), STATUS[v.status], v.pago ? 'Sim' : 'Não',
        ...[t.receita, t.custo, t.taxas, v.custoEnvio || 0, t.lucro].map((n) => n.toFixed(2).replace('.', ',')),
      ])
    }
    const csv = linhas.map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n')
    baixar(`vendas-${hoje()}.csv`, '﻿' + csv, 'text/csv;charset=utf-8')
  }

  const importar = async (f: File) => {
    try {
      const dados = JSON.parse(await f.text()) as DB
      if (!dados || dados.versao !== 1 || !Array.isArray(dados.vendas)) throw new Error()
      if (confirmar('Substituir TODOS os dados atuais pelos do backup?')) {
        substituir({ ...dbInicial(), ...dados })
        setMsg('Backup restaurado.')
      }
    } catch {
      setMsg('Arquivo inválido: use um backup gerado por este sistema.')
    }
  }

  return (
    <>
      <Cabecalho titulo="Ajustes" sub="Parâmetros usados no cálculo de custo" />

      <section className="cartao">
        <h3>Loja e custos de produção</h3>
        <div className="form-grade">
          <Campo label="Nome da loja"><input value={c.nomeLoja} onChange={(e) => set({ nomeLoja: e.target.value })} /></Campo>
          <Campo label="Preço da energia (R$/kWh)" dica="Valor total da conta ÷ kWh consumidos"><Num value={c.kwhPreco} onChange={(n) => set({ kwhPreco: n })} /></Campo>
          <Campo label="Consumo da impressora (W)" dica={`Média em uso. Dá ${R$(custoLuzHora)} por hora`}><Num value={c.impressoraWatts} onChange={(n) => set({ impressoraWatts: n })} /></Campo>
          <Campo label="Desgaste da máquina (R$/h)" dica="Preço da impressora ÷ horas de vida útil + manutenção"><Num value={c.custoHoraMaquina} onChange={(n) => set({ custoHoraMaquina: n })} /></Campo>
          <Campo label="Sua hora de trabalho (R$/h)" dica="Para acabamento, pintura e montagem"><Num value={c.valorHoraTrabalho} onChange={(n) => set({ valorHoraTrabalho: n })} /></Campo>
          <Campo label="Taxa de falha (%)" dica="Impressões perdidas / reimpressões"><Num value={c.taxaFalhaPct} onChange={(n) => set({ taxaFalhaPct: n })} /></Campo>
          <Campo label="Lucro desejado (% do preço)" dica="Usado no preço sugerido"><Num value={c.margemPadraoPct} onChange={(n) => set({ margemPadraoPct: n })} /></Campo>
        </div>
        <details className="ajuda">
          <summary>Como calcular o desgaste da máquina?</summary>
          <p>Exemplo: impressora de R$ 3.000 com vida útil estimada de 5.000 horas = R$ 0,60/h. Some peças de reposição (bicos, correias, PEI): se gasta uns R$ 400 a cada 1.000 h, mais R$ 0,40/h. Total ≈ R$ 1,00/h.</p>
        </details>
      </section>

      <section className="cartao">
        <h3>Canais de venda e taxas</h3>
        <p className="nota">As taxas são copiadas para a venda no momento do registro. Mudar aqui não altera vendas antigas.</p>
        <div className="canais">
          <div className="canal cab"><span>Canal</span><span>Taxa %</span><span>Taxa fixa R$</span><span /></div>
          {db.canais.map((k) => (
            <div className="canal" key={k.id}>
              <input value={k.nome} onChange={(e) => setCanal({ ...k, nome: e.target.value })} aria-label="Nome do canal" />
              <Num value={k.taxaPct} onChange={(n) => setCanal({ ...k, taxaPct: n })} />
              <Num value={k.taxaFixa} onChange={(n) => setCanal({ ...k, taxaFixa: n })} />
              <button className="btn-icone" aria-label={`Remover ${k.nome}`}
                onClick={() => confirmar(`Remover o canal "${k.nome}"?`) && update((d) => remover(d, 'canais', k.id))}>✕</button>
            </div>
          ))}
        </div>
        <button className="btn" onClick={() => setCanal({ id: uid(), nome: 'Novo canal', taxaPct: 0, taxaFixa: 0 })}>+ Adicionar canal</button>
        <p className="nota">Confira as taxas atuais de cada marketplace; elas mudam com frequência e variam por tipo de anúncio.</p>
      </section>

      <section className="cartao">
        <h3>Backup e exportação</h3>
        <p className="nota">
          Os dados ficam salvos <strong>neste navegador, neste aparelho</strong>. Faça backup com frequência (ex.: toda semana) e guarde o arquivo
          no Google Drive. Para usar em outro aparelho, restaure o backup lá.
        </p>
        <div className="linha-botoes">
          <button className="btn primario" onClick={() => baixar(`backup-gestao3d-${hoje()}.json`, JSON.stringify(db, null, 2), 'application/json')}>Baixar backup</button>
          <button className="btn" onClick={() => arquivo.current?.click()}>Restaurar backup</button>
          <button className="btn" onClick={exportarCSV} disabled={!db.vendas.length}>Exportar vendas (Excel/CSV)</button>
          <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importar(e.target.files[0])} />
        </div>
        {msg && <p className="nota">{msg}</p>}
        <hr />
        <div className="linha-botoes">
          <button className="btn" onClick={() => confirmar('Adicionar dados de exemplo para testar? (pode apagar depois com "Apagar tudo")') && substituir(exemplo())}>Carregar dados de exemplo</button>
          <button className="btn perigo" onClick={() => confirmar('Apagar TODOS os dados? Isso não pode ser desfeito. Baixe um backup antes.') && substituir(dbInicial())}>Apagar tudo</button>
        </div>
      </section>
    </>
  )
}

function exemplo(): DB {
  const db = dbInicial()
  const d = (diasAtras: number) => {
    const x = new Date()
    x.setDate(x.getDate() - diasAtras)
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  }
  const f1 = { id: uid(), material: 'PLA', cor: 'Preto', marca: 'Voolt', precoKg: 99.9, estoqueInicialG: 1500, minimoG: 400 }
  const f2 = { id: uid(), material: 'PLA Silk', cor: 'Dourado', marca: '3D Lab', precoKg: 129.9, estoqueInicialG: 600, minimoG: 300 }
  const f3 = { id: uid(), material: 'PETG', cor: 'Branco', marca: 'Voolt', precoKg: 109.9, estoqueInicialG: 2000, minimoG: 500 }
  db.filamentos = [f1, f2, f3]
  const p = [
    { id: uid(), nome: 'Vaso geométrico M', categoria: 'Decoração', filamentoId: f2.id, gramas: 120, horas: 5, minutosTrabalho: 10, extras: 3, preco: 65 },
    { id: uid(), nome: 'Chaveiro personalizado', categoria: 'Brindes', filamentoId: f1.id, gramas: 8, horas: 0.5, minutosTrabalho: 3, extras: 1, preco: 12 },
    { id: uid(), nome: 'Suporte de headset', categoria: 'Gamer', filamentoId: f1.id, gramas: 140, horas: 6, minutosTrabalho: 15, extras: 2.5, preco: 79.9 },
    { id: uid(), nome: 'Organizador de mesa', categoria: 'Escritório', filamentoId: f3.id, gramas: 210, horas: 8, minutosTrabalho: 10, extras: 3, preco: 89.9 },
  ]
  db.produtos = p
  const [balcao, insta, cartao, shopee] = db.canais
  let n = 1
  const venda = (dias: number, cliente: string, canal: Canal, itens: [number, number][], status: DB['vendas'][number]['status'], pago: boolean, frete = 0, envio = 0) => {
    const its = itens.map(([idx, q]) => {
      const pr = p[idx]
      const fil = db.filamentos.find((f) => f.id === pr.filamentoId)!
      const mat = (pr.gramas / 1000) * fil.precoKg
      const en = pr.horas * (db.config.impressoraWatts / 1000) * db.config.kwhPreco
      const maq = pr.horas * db.config.custoHoraMaquina
      const custo = (mat + en + maq) * (1 + db.config.taxaFalhaPct / 100) + (pr.minutosTrabalho / 60) * db.config.valorHoraTrabalho + pr.extras
      return { id: uid(), produtoId: pr.id, descricao: pr.nome, qtd: q, precoUnit: pr.preco, filamentoId: pr.filamentoId, gramas: pr.gramas, horas: pr.horas, minutosTrabalho: pr.minutosTrabalho, extras: pr.extras, custoUnit: custo }
    })
    db.vendas.push({ id: uid(), numero: n++, data: d(dias), cliente, contato: '', canalId: canal.id, taxaPct: canal.taxaPct, taxaFixa: canal.taxaFixa, itens: its, freteCobrado: frete, custoEnvio: envio, desconto: 0, status, pago, obs: '' })
  }
  venda(150, 'Ana Souza', insta, [[0, 2]], 'entregue', true)
  venda(120, 'Carlos Lima', shopee, [[2, 1]], 'entregue', true, 15, 15)
  venda(95, 'Empresa XYZ', balcao, [[1, 40]], 'entregue', true)
  venda(70, 'Juliana R.', cartao, [[3, 1], [0, 1]], 'entregue', true)
  venda(40, 'Pedro H.', shopee, [[2, 2]], 'entregue', true, 18, 18)
  venda(20, 'Marina C.', insta, [[0, 1], [1, 3]], 'entregue', true)
  venda(8, 'Loja Bella', balcao, [[1, 25]], 'pronto', false)
  venda(3, 'Rafael M.', shopee, [[3, 1]], 'producao', false, 20, 20)
  venda(1, 'Bruna T.', insta, [[0, 3]], 'orcamento', false)
  db.proxNumero = n
  const desp = (dias: number, categoria: string, descricao: string, valor: number) => db.despesas.push({ id: uid(), data: d(dias), categoria, descricao, valor })
  for (const m of [150, 120, 90, 60, 30, 2]) {
    desp(m, 'Marketing / anúncios', 'Impulsionamento Instagram', 50)
    desp(m + 1, 'Internet / software', 'Internet', 99.9)
  }
  desp(100, 'Manutenção / peças', 'Bico 0.4 + correia', 85)
  desp(45, 'Embalagem', 'Caixas e plástico bolha', 120)
  db.despesas.push({ id: uid(), data: d(10), categoria: 'Compra de filamento', descricao: '2× PLA Preto Voolt', valor: 199.8, filamentoId: f1.id, gramas: 2000 })
  return db
}
