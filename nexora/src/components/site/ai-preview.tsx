import { Sparkles } from "lucide-react";

const CONVO = [
  { q: "Quanto faturei neste mês?", a: ["Até hoje, R$ 184.320 recebidos — 12,4% acima de outubro.", "Vendas confirmadas somam R$ 201.540; a diferença está em contas a receber."] },
  { q: "Quais clientes estão devendo?", a: ["3 clientes, R$ 6.140 em atraso:", "Padaria Central — R$ 3.280 (18 dias)", "Empório Serra — R$ 1.912 (9 dias)", "Café da Praça — R$ 948 (4 dias)"] },
];

export function AiPreview() {
  return (
    <div className="rounded-xl border border-navy/12 bg-white shadow-[0_30px_80px_-30px_rgba(28,110,164,0.4)] p-4 sm:p-5" aria-hidden>
      <div className="flex items-center gap-2 border-b border-navy/12 pb-3">
        <span className="grid size-6 place-items-center rounded-md bg-[#4aa8e0]"><Sparkles className="size-3.5 text-white" /></span>
        <span className="text-[13px] font-medium text-navy">NEXORA AI</span>
        <span className="ml-auto rounded-full border border-navy/12 px-2 py-0.5 text-[10.5px] text-navy/60">somente dados da sua empresa</span>
      </div>
      <div className="mt-4 space-y-4">
        {CONVO.map((c) => (
          <div key={c.q} className="space-y-2">
            <div className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-[#ff168d] px-3 py-2 text-[13px] text-white">{c.q}</div>
            <div className="max-w-[92%] rounded-lg rounded-bl-sm border border-[#4aa8e0]/30 bg-[#4aa8e0]/10 px-3 py-2.5 text-[13px] leading-relaxed text-navy/88">
              {c.a.map((l, i) => (
                <p key={i} className={i > 0 && c.a.length > 2 ? "flex justify-between gap-4 tabular text-navy/78" : ""}>{l}</p>
              ))}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2 rounded-lg border border-navy/12 px-3 py-2.5 text-[13px] text-navy/55">
          Pergunte sobre vendas, caixa, estoque…
          <span className="ml-auto h-4 w-px animate-pulse bg-navy/50" />
        </div>
      </div>
    </div>
  );
}
