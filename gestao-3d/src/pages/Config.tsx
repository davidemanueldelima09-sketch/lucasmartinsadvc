import { useEffect, useRef, useState } from 'react'
import { useDB, uid, salvar, remover, dbInicial, hoje, lerDBLocal, temDadosLocais, COLECOES } from '../store'
import { totaisVenda, custoProducao, normalizar, STATUS } from '../calc'
import { useConta } from '../conta'
import { supabase } from '../supabase'
import type { Canal, Config as Cfg, DB, Impressora } from '../types'
import { Cabecalho, Campo, Num, R$, confirmar } from '../ui'

export default function Config() {
  const { db, update, substituir, modo } = useDB()
  const [msg, setMsg] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)
  const set = (c: Partial<Cfg>) => update((d) => ({ ...d, config: { ...d.config, ...c } }))
  const setCanal = (c: Canal) => update((d) => salvar(d, 'canais', c))
  const setImp = (i: Impressora) => update((d) => salvar(d, 'impressoras', i))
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
    const linhas = [['Numero', 'Data', 'Prazo', 'Cliente', 'Contato', 'Canal', 'Itens', 'Status', 'Pago', 'Total', 'Custo', 'Taxas', 'Envio', 'Lucro']]
    for (const v of db.vendas) {
      const t = totaisVenda(v)
      linhas.push([
        String(v.numero), v.data, v.prazo, v.cliente, v.contato, db.canais.find((k) => k.id === v.canalId)?.nome ?? '',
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
        substituir(normalizar(dados as never, dbInicial()))
        setMsg('Backup restaurado.')
      }
    } catch {
      setMsg('Arquivo inválido: use um backup gerado por este sistema.')
    }
  }

  return (
    <>
      <Cabecalho titulo="Ajustes" sub="Conta, equipe e parâmetros usados no cálculo de custo" />

      <Conta />

      <section className="cartao">
        <h3>Loja e custos de produção</h3>
        <div className="form-grade">
          <Campo label="Nome da loja"><input value={c.nomeLoja} onChange={(e) => set({ nomeLoja: e.target.value })} /></Campo>
          <Campo label="Preço da energia (R$/kWh)" dica="Valor total da conta ÷ kWh consumidos"><Num value={c.kwhPreco} onChange={(n) => set({ kwhPreco: n })} /></Campo>
          <Campo label="Sua hora de trabalho (R$/h)" dica="Para acabamento, pintura e montagem"><Num value={c.valorHoraTrabalho} onChange={(n) => set({ valorHoraTrabalho: n })} /></Campo>
          <Campo label="Taxa de falha (%)" dica="Impressões perdidas / reimpressões"><Num value={c.taxaFalhaPct} onChange={(n) => set({ taxaFalhaPct: n })} /></Campo>
          <Campo label="Lucro desejado (% do preço)" dica="Usado no preço sugerido"><Num value={c.margemPadraoPct} onChange={(n) => set({ margemPadraoPct: n })} /></Campo>
        </div>
      </section>

      <section className="cartao">
        <h3>Impressoras</h3>
        <p className="nota">Cada impressora tem consumo e desgaste próprios. Escolha a impressora em cada produto para o custo ficar exato.</p>
        <div className="canais">
          <div className="canal imp cab"><span>Nome</span><span>Consumo (W)</span><span>Desgaste R$/h</span><span /></div>
          {db.impressoras.map((i) => (
            <div className="canal imp" key={i.id}>
              <input value={i.nome} onChange={(e) => setImp({ ...i, nome: e.target.value })} aria-label="Nome da impressora" />
              <Num value={i.watts} onChange={(n) => setImp({ ...i, watts: n })} />
              <Num value={i.custoHora} onChange={(n) => setImp({ ...i, custoHora: n })} />
              <button className="btn-icone" aria-label={`Remover ${i.nome}`}
                onClick={() => confirmar(`Remover a impressora "${i.nome}"? Produtos que usam ela passam a usar o padrão.`) && update((d) => remover(d, 'impressoras', i.id))}>✕</button>
            </div>
          ))}
          <div className="canal imp padrao">
            <span>Padrão (sem impressora definida)</span>
            <Num value={c.impressoraWatts} onChange={(n) => set({ impressoraWatts: n })} />
            <Num value={c.custoHoraMaquina} onChange={(n) => set({ custoHoraMaquina: n })} />
            <span />
          </div>
        </div>
        <button className="btn" onClick={() => setImp({ id: uid(), nome: `Impressora ${db.impressoras.length + 1}`, watts: c.impressoraWatts, custoHora: c.custoHoraMaquina })}>+ Adicionar impressora</button>
        <p className="nota">Energia padrão: {R$(custoLuzHora)} por hora de impressão.</p>
        <details className="ajuda">
          <summary>Como calcular o desgaste da máquina?</summary>
          <p>Exemplo: impressora de R$ 3.000 com vida útil estimada de 5.000 horas = R$ 0,60/h. Some peças de reposição (bicos, correias, PEI): se gasta uns R$ 400 a cada 1.000 h, mais R$ 0,40/h. Total ≈ R$ 1,00/h. Consumo: impressoras FDM comuns usam 100–200 W em média (a mesa aquecida puxa mais no início).</p>
        </details>
      </section>

      <section className="cartao">
        <h3>Metas mensais</h3>
        <p className="nota">Aparecem no Painel com uma barra de progresso e se você está no ritmo. Deixe 0 para não usar.</p>
        <div className="form-grade">
          <Campo label="Meta de faturamento (R$)"><Num value={c.metaFaturamento} onChange={(n) => set({ metaFaturamento: n })} /></Campo>
          <Campo label="Meta de lucro líquido (R$)"><Num value={c.metaLucro} onChange={(n) => set({ metaLucro: n })} /></Campo>
        </div>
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
          {modo.tipo === 'nuvem'
            ? 'Seus dados estão na nuvem. Mesmo assim, um backup de vez em quando não faz mal.'
            : 'Os dados ficam salvos só neste navegador. Faça backup com frequência e guarde no Google Drive, ou ative a nuvem acima.'}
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
          <button className="btn" onClick={() => confirmar('Substituir os dados atuais por dados de exemplo para testar? (pode apagar depois com "Apagar tudo")') && substituir(exemplo(db))}>Carregar dados de exemplo</button>
          <button className="btn perigo" onClick={() => confirmar('Apagar TODOS os dados da loja? Isso não pode ser desfeito. Baixe um backup antes.') && substituir({ ...dbInicial(), config: { ...dbInicial().config, nomeLoja: db.config.nomeLoja } })}>Apagar tudo</button>
        </div>
      </section>
    </>
  )
}

/* ---------- conta e equipe ---------- */
type Membro = { user_id: string; email: string | null; papel: string }

function Conta() {
  const { db, update, modo } = useDB()
  const conta = useConta()
  const [membros, setMembros] = useState<Membro[]>([])
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const lojaId = modo.tipo === 'nuvem' ? modo.lojaId : ''
  const locais = modo.tipo === 'nuvem' ? lerDBLocal() : null

  const carregar = async () => {
    if (!lojaId) return
    const { data } = await supabase.from('g3d_membros').select('user_id,email,papel').eq('loja_id', lojaId).order('criado_em')
    if (data) setMembros(data)
  }
  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lojaId])

  if (modo.tipo === 'local')
    return (
      <section className="cartao destaque-nuvem">
        <h3>Salvar na nuvem</h3>
        <p className="nota">
          Hoje os dados estão só neste aparelho. Com uma conta, tudo fica salvo na nuvem, sincroniza entre computador e celular em tempo real e você pode
          dar acesso à sua equipe. Os dados atuais são levados junto.
        </p>
        <button className="btn primario" onClick={conta.irParaNuvem}>Entrar ou criar conta</button>
      </section>
    )

  const adicionar = async () => {
    setOcupado(true)
    setMsg(null)
    const { data, error } = await supabase.functions.invoke('g3d-membro', { body: { loja_id: lojaId, email, senha } })
    let erro = (data as { erro?: string })?.erro
    if (error && !erro) {
      try {
        erro = (await (error as { context?: Response }).context?.json())?.erro
      } catch { /* ignora */ }
      erro = erro || error.message
    }
    if (erro) setMsg({ tipo: 'erro', texto: erro })
    else {
      setMsg({
        tipo: 'ok',
        texto: (data as { criada?: boolean }).criada
          ? `Conta criada para ${email}. Envie o endereço do sistema, o e-mail e a senha para a pessoa entrar (ela pode trocar a senha depois em "Esqueci a senha").`
          : `${email} já tinha conta e agora tem acesso à loja.`,
      })
      setEmail('')
      setSenha('')
      carregar()
    }
    setOcupado(false)
  }

  const removerMembro = async (m: Membro) => {
    if (!confirmar(`Tirar o acesso de ${m.email}?`)) return
    const { error } = await supabase.from('g3d_membros').delete().eq('loja_id', lojaId).eq('user_id', m.user_id)
    if (error) setMsg({ tipo: 'erro', texto: error.message })
    carregar()
  }

  const enviarLocais = () => {
    if (!locais || !confirmar(`Juntar os dados guardados neste aparelho (${locais.vendas.length} vendas, ${locais.produtos.length} produtos) com os da nuvem?`)) return
    update((d) => {
      const r: DB = { ...d }
      for (const c of COLECOES) {
        const ids = new Set((d[c] as { id: string }[]).map((x) => x.id))
        ;(r as unknown as Record<string, unknown[]>)[c] = [...(d[c] as { id: string }[]), ...(locais[c] as { id: string }[]).filter((x) => !ids.has(x.id))]
      }
      return r
    })
    try {
      localStorage.setItem('gestao3d:db:enviado', '1')
    } catch { /* ignora */ }
    setMsg({ tipo: 'ok', texto: 'Dados deste aparelho enviados para a nuvem.' })
  }
  let jaEnviado = false
  try {
    jaEnviado = localStorage.getItem('gestao3d:db:enviado') === '1'
  } catch { /* ignora */ }

  return (
    <section className="cartao">
      <h3>Conta e equipe</h3>
      <div className="conta-linha">
        <div>
          <strong>{modo.email}</strong>
          <small className="bloco mudo">{modo.dono ? 'Dono da loja' : 'Membro da equipe'} · {modo.lojaNome}</small>
        </div>
        <div className="linha-botoes">
          {conta.lojas.length > 1 && (
            <select value={modo.lojaId} onChange={(e) => conta.trocarLoja(e.target.value)} aria-label="Trocar de loja">
              {conta.lojas.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            </select>
          )}
          <button className="btn" onClick={conta.sair}>Sair</button>
        </div>
      </div>

      <h4 className="secao">Quem tem acesso</h4>
      <ul className="membros">
        {membros.map((m) => (
          <li key={m.user_id}>
            <span>{m.email ?? 'sem e-mail'} {m.user_id === modo.userId && <small className="mudo">(você)</small>}</span>
            <span className="etiqueta info">{m.papel === 'dono' ? 'Dono' : 'Equipe'}</span>
            {modo.dono && m.papel !== 'dono' && <button className="btn-icone" aria-label={`Remover ${m.email}`} onClick={() => removerMembro(m)}>✕</button>}
          </li>
        ))}
      </ul>
      {modo.dono ? (
        <>
          <p className="nota">Adicione quem trabalha com você. Se a pessoa ainda não tem conta, defina uma senha inicial (10+ caracteres) e passe para ela.</p>
          <div className="form-grade">
            <Campo label="E-mail da pessoa"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Campo>
            <Campo label="Senha inicial" dica="Só para contas novas"><input type="text" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="off" /></Campo>
          </div>
          <button className="btn primario" style={{ marginTop: 10 }} disabled={ocupado || !email} onClick={adicionar}>{ocupado ? 'Adicionando…' : 'Dar acesso'}</button>
        </>
      ) : (
        <p className="nota">Só o dono da loja pode adicionar ou remover pessoas.</p>
      )}
      {msg && <p className={'msg ' + msg.tipo}>{msg.texto}</p>}
      {temDadosLocais(locais) && !jaEnviado && (
        <>
          <hr />
          <p className="nota">Este aparelho tem dados que foram cadastrados antes de entrar na conta.</p>
          <button className="btn" onClick={enviarLocais}>Enviar dados deste aparelho para a nuvem</button>
        </>
      )}
      <p className="nota">Total na nuvem: {db.vendas.length} vendas, {db.produtos.length} produtos, {db.despesas.length} despesas.</p>
    </section>
  )
}

/* ---------- dados de exemplo ---------- */
function exemplo(atual: DB): DB {
  const db = dbInicial()
  db.config = { ...atual.config, metaFaturamento: 1500, metaLucro: 500 }
  db.canais = atual.canais.length ? atual.canais : db.canais
  const d = (diasAtras: number) => {
    const x = new Date()
    x.setDate(x.getDate() - diasAtras)
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  }
  const i1 = { id: uid(), nome: 'Bambu A1', watts: 95, custoHora: 0.9 }
  const i2 = { id: uid(), nome: 'Ender 3 V3', watts: 160, custoHora: 0.7 }
  db.impressoras = [i1, i2]
  const f1 = { id: uid(), material: 'PLA', cor: 'Preto', marca: 'Voolt', precoKg: 99.9, estoqueInicialG: 1500, minimoG: 400 }
  const f2 = { id: uid(), material: 'PLA Silk', cor: 'Dourado', marca: '3D Lab', precoKg: 129.9, estoqueInicialG: 900, minimoG: 300 }
  const f3 = { id: uid(), material: 'PETG', cor: 'Branco', marca: 'Voolt', precoKg: 109.9, estoqueInicialG: 2000, minimoG: 500 }
  const f4 = { id: uid(), material: 'PLA', cor: 'Vermelho', marca: 'Voolt', precoKg: 99.9, estoqueInicialG: 800, minimoG: 300 }
  db.filamentos = [f1, f2, f3, f4]
  const p = [
    { id: uid(), nome: 'Vaso geométrico M', categoria: 'Decoração', materiais: [{ filamentoId: f2.id, gramas: 120 }], impressoraId: i2.id, horas: 5, minutosTrabalho: 10, extras: 3, preco: 65 },
    { id: uid(), nome: 'Chaveiro personalizado', categoria: 'Brindes', materiais: [{ filamentoId: f1.id, gramas: 5 }, { filamentoId: f3.id, gramas: 3 }], impressoraId: i1.id, horas: 0.5, minutosTrabalho: 3, extras: 1, preco: 12 },
    { id: uid(), nome: 'Suporte de headset', categoria: 'Gamer', materiais: [{ filamentoId: f1.id, gramas: 140 }], impressoraId: i2.id, horas: 6, minutosTrabalho: 15, extras: 2.5, preco: 79.9 },
    { id: uid(), nome: 'Organizador de mesa', categoria: 'Escritório', materiais: [{ filamentoId: f3.id, gramas: 210 }], impressoraId: i2.id, horas: 8, minutosTrabalho: 10, extras: 3, preco: 89.9 },
    { id: uid(), nome: 'Miniatura colorida', categoria: 'Colecionáveis', materiais: [{ filamentoId: f4.id, gramas: 25 }, { filamentoId: f1.id, gramas: 10 }, { filamentoId: f3.id, gramas: 15 }], impressoraId: i1.id, horas: 4, minutosTrabalho: 20, extras: 1, preco: 59.9 },
  ]
  db.produtos = p
  const [balcao, insta, cartao, shopee] = db.canais
  let n = 1
  const venda = (dias: number, cliente: string, contato: string, canal: Canal, itens: [number, number][], status: DB['vendas'][number]['status'], pago: boolean, frete = 0, envio = 0, prazo = '') => {
    const its = itens.map(([idx, q]) => {
      const pr = p[idx]
      return { id: uid(), produtoId: pr.id, descricao: pr.nome, qtd: q, precoUnit: pr.preco, materiais: pr.materiais.map((m) => ({ ...m })), impressoraId: pr.impressoraId, horas: pr.horas, minutosTrabalho: pr.minutosTrabalho, extras: pr.extras, custoUnit: custoProducao(db, pr).total }
    })
    db.vendas.push({ id: uid(), numero: n++, data: d(dias), prazo, cliente, contato, canalId: canal?.id ?? '', taxaPct: canal?.taxaPct ?? 0, taxaFixa: canal?.taxaFixa ?? 0, itens: its, freteCobrado: frete, custoEnvio: envio, desconto: 0, status, pago, obs: '' })
  }
  venda(150, 'Ana Souza', '(88) 99999-1234', insta, [[0, 2]], 'entregue', true)
  venda(120, 'Carlos Lima', '', shopee, [[2, 1]], 'entregue', true, 15, 15)
  venda(95, 'Empresa XYZ', 'compras@xyz.com', balcao, [[1, 40]], 'entregue', true)
  venda(80, 'Ana Souza', '(88) 99999-1234', insta, [[4, 2]], 'entregue', true)
  venda(70, 'Juliana R.', '@juliana.r', cartao, [[3, 1], [0, 1]], 'entregue', true)
  venda(40, 'Pedro H.', '', shopee, [[2, 2]], 'entregue', true, 18, 18)
  venda(25, 'Empresa XYZ', 'compras@xyz.com', balcao, [[1, 60]], 'entregue', true)
  venda(20, 'Marina C.', '@marina.c', insta, [[0, 1], [1, 3]], 'entregue', true)
  venda(8, 'Loja Bella', '(88) 98888-0000', balcao, [[1, 25], [4, 3]], 'pronto', false, 0, 0, d(-2))
  venda(6, 'Rafael M.', '', shopee, [[3, 1]], 'producao', false, 20, 20, d(1))
  venda(2, 'Ana Souza', '(88) 99999-1234', insta, [[4, 1]], 'producao', true, 0, 0, d(-5))
  venda(1, 'Bruna T.', '@bruna.t', insta, [[0, 3]], 'orcamento', false)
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
