import { Sparkles } from "lucide-react";

const CONVO = [
  { q: "Quanto faturei neste mês?", a: ["Até hoje, R$ 184.320 recebidos — 12,4% acima de outubro.", "Vendas confirmadas somam R$ 201.540; a diferença está em contas a receber."] },
  { q: "Quais clientes estão devendo?", a: ["3 clientes, R$ 6.140 em atraso:", "Padaria Central — R$ 3.280 (18 dias)", "Empório Serra — R$ 1.912 (9 dias)", "Café da Praça — R$ 948 (4 dias)"] },
];

export function AiPreview() {
  return (
    <div className="rounded-xl border border-white/10 bg-[#141416] p-4 sm:p-5" aria-hidden>
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <span className="grid size-6 place-items-center rounded-md bg-[#852bde]"><Sparkles className="size-3.5 text-white" /></span>
        <span className="text-[13px] font-medium text-white">NEXORA AI</span>
        <span className="ml-auto rounded-full border border-white/10 px-2 py-0.5 text-[10.5px] text-white/50">somente dados da sua empresa</span>
      </div>
      <div className="mt-4 space-y-4">
        {CONVO.map((c) => (
          <div key={c.q} className="space-y-2">
            <div className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-white px-3 py-2 text-[13px] text-[#0b0b0d]">{c.q}</div>
            <div className="max-w-[92%] rounded-lg rounded-bl-sm border border-[#852bde]/30 bg-[#852bde]/10 px-3 py-2.5 text-[13px] leading-relaxed text-white/85">
              {c.a.map((l, i) => (
                <p key={i} className={i > 0 && c.a.length > 2 ? "flex justify-between gap-4 tabular text-white/70" : ""}>{l}</p>
              ))}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-[13px] text-white/35">
          Pergunte sobre vendas, caixa, estoque…
          <span className="ml-auto h-4 w-px animate-pulse bg-white/50" />
        </div>
      </div>
    </div>
  );
}
