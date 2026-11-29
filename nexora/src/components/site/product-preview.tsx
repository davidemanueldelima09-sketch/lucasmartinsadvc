/**
 * Prévia do produto construída em HTML/CSS (sem imagens), fiel ao painel real.
 * Cores explícitas: representa uma captura de tela, não segue o tema do site.
 */
const BARS = [
  [38, 26], [44, 30], [41, 33], [52, 31], [48, 36], [57, 34], [61, 39], [55, 37], [66, 41], [72, 40], [69, 44], [80, 46],
];
const MONTHS = ["dez", "jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov"];

export function ProductPreview() {
  return (
    <div className="relative select-none overflow-hidden rounded-xl border border-white bg-[#f3faff] shadow-[0_40px_100px_-20px_rgba(28,110,164,0.45)] ring-1 ring-black/5" aria-hidden>
      <div className="flex h-8 items-center gap-1.5 border-b border-[#dcebf5] bg-white px-3">
        <span className="size-2.5 rounded-full bg-[#dcebf5]" />
        <span className="size-2.5 rounded-full bg-[#dcebf5]" />
        <span className="size-2.5 rounded-full bg-[#dcebf5]" />
        <span className="ml-3 hidden rounded bg-[#f3f3f2] px-2 py-0.5 font-mono text-[10px] text-[#8a8a90] sm:block">aurora.nexora.app</span>
      </div>
      <div className="flex">
        <div className="hidden w-40 shrink-0 border-r border-[#dcebf5] bg-[#e4f4fe] px-2.5 py-3 sm:block">
          <div className="mb-4 flex items-center gap-1.5 px-1.5">
            <span className="grid size-4 place-items-center rounded bg-[#0f2942]"><span className="size-1.5 rounded-full bg-[#ff168d]" /></span>
            <span className="text-[9.5px] font-semibold tracking-[0.14em] text-[#0f2942]">NEXORA</span>
          </div>
          {["Painel", "NEXORA AI", "CRM", "Vendas", "Financeiro", "Estoque", "Compras", "Relatórios"].map((l, i) => (
            <div key={l} className={`mb-0.5 flex items-center gap-2 rounded px-1.5 py-1 text-[10px] ${i === 0 ? "bg-white font-medium text-[#0f2942] shadow-sm" : "text-[#5a6d80]"}`}>
              <span className={`size-2 rounded-sm ${i === 0 ? "bg-[#ff168d]" : i === 1 ? "bg-[#2f8fd0]" : "bg-[#0f2942]/15"}`} />
              {l}
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1 p-3 sm:p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[9px] text-[#8a8a90]">sábado, 28 de novembro</p>
              <p className="text-[13px] font-semibold tracking-tight text-[#0f2942]">Boa tarde, Marina</p>
            </div>
            <span className="rounded bg-[#ff168d] px-2 py-1 text-[9px] font-medium text-white">Novo pedido</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              ["Faturamento do mês", "R$ 184.320", "+12,4%", true],
              ["Despesas do mês", "R$ 97.410", "−3,1%", true],
              ["A receber", "R$ 52.880", "R$ 6.140 vencido", false],
              ["Saldo em caixa", "R$ 231.905", "R$ 41.200 a pagar", null],
            ].map(([l, v, d, good], i) => (
              <div key={String(l)} className={`rounded-md border border-[#dcebf5] bg-white p-2 ${i > 1 ? "hidden lg:block" : ""}`}>
                <p className="text-[8.5px] text-[#6b6b70]">{l}</p>
                <p className="mt-1 text-[13px] font-semibold tracking-tight text-[#0f2942] tabular">{v}</p>
                <p className={`mt-1 text-[8px] ${good === true ? "text-[#0f9f6e]" : good === false ? "text-[#c20068]" : "text-[#9a9a9f]"}`}>{d}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 grid gap-2 lg:grid-cols-3">
            <div className="rounded-md border border-[#dcebf5] bg-white p-2.5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <p className="text-[9.5px] font-semibold text-[#0f2942]">Receitas x despesas</p>
                <div className="flex gap-2 text-[8px] text-[#6b6b70]">
                  <span className="flex items-center gap-1"><span className="size-1.5 rounded-sm bg-[#ff168d]" />Receitas</span>
                  <span className="flex items-center gap-1"><span className="size-1.5 rounded-sm bg-[#4aa8e0]" />Despesas</span>
                </div>
              </div>
              <div className="mt-2 flex h-24 items-end gap-[5px] border-b border-[#ececea] sm:h-28">
                {BARS.map(([a, b], i) => (
                  <div key={i} className="flex h-full flex-1 items-end justify-center gap-[2px]">
                    <span className="w-full max-w-[7px] rounded-t-[2px] bg-[#ff168d]" style={{ height: `${a}%` }} />
                    <span className="w-full max-w-[7px] rounded-t-[2px] bg-[#4aa8e0]" style={{ height: `${b}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex gap-[5px]">
                {MONTHS.map((m) => <span key={m} className="flex-1 text-center text-[7px] text-[#9a9a9f]">{m}</span>)}
              </div>
            </div>
            <div className="hidden rounded-md border border-[#dcebf5] bg-white p-2.5 lg:block">
              <p className="text-[9.5px] font-semibold text-[#0f2942]">Últimos pedidos</p>
              {[
                ["Mercado Bom Preço", "R$ 4.380", "Confirmado"],
                ["Empório Serra", "R$ 1.912", "Entregue"],
                ["Padaria Central", "R$ 760", "Rascunho"],
                ["Rede Vila Nova", "R$ 9.245", "Confirmado"],
              ].map(([c, v, s]) => (
                <div key={c} className="mt-2 flex items-center justify-between border-t border-[#f0f0ef] pt-2">
                  <div className="min-w-0">
                    <p className="truncate text-[9px] font-medium text-[#0f2942]">{c}</p>
                    <p className="text-[7.5px] text-[#9a9a9f]">{s}</p>
                  </div>
                  <span className="text-[9px] font-medium text-[#0f2942] tabular">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-md border border-[#4aa8e0]/25 bg-[#e4f4fe] px-2.5 py-2">
            <span className="grid size-4 shrink-0 place-items-center rounded bg-[#4aa8e0] text-[8px] text-white">✦</span>
            <p className="truncate text-[9px] text-[#1c6ea4]"><span className="font-semibold">NEXORA AI:</span> 3 clientes somam R$ 6.140 em atraso. O maior é Padaria Central (18 dias).</p>
          </div>
        </div>
      </div>
    </div>
  );
}
