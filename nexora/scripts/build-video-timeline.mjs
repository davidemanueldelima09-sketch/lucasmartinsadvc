// Monta a linha do tempo do vídeo a partir da duração real de cada fala.
// Uso: node scripts/build-video-timeline.mjs <pasta-dos-audios>
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const LEAD = 0.5;   // a fala começa 0,5 s depois do início da cena
const TAIL = 0.9;   // respiro depois da fala
const SCRIPT = [
  ["intro", "01_intro", "Este é o NEXORA. Gestão inteligente para pequenas e médias empresas.", 6.5],
  ["problem", "02_problem", "Planilhas desatualizadas, pedidos perdidos no WhatsApp, estoque contado à mão… e sistemas que não conversam. Sua empresa hoje é assim? E se estivesse tudo em um só lugar?", 12],
  ["solution", "03_solution", "Conheça o NEXORA: um único sistema que conecta vendas, estoque, financeiro e a sua equipe.", 7],
  ["f1", "04_f1", "No painel, você acompanha faturamento, despesas, contas a receber e o saldo em caixa, em tempo real.", 6],
  ["f2", "05_f2", "No CRM, cada oportunidade avança pelo funil, com o histórico completo de cada cliente.", 6],
  ["f3", "06_f3", "O cliente aprovou o orçamento? Em um clique, ele vira pedido. Ao confirmar, o estoque baixa e a conta a receber é criada.", 6],
  ["f4", "07_f4", "O financeiro organiza contas a pagar e a receber, e mostra o resultado real do mês no DRE.", 6],
  ["f5", "08_f5", "O estoque é controlado por depósito, com transferências, inventário e entrada automática quando a compra chega.", 6],
  ["f6", "09_f6", "Na produção, a ficha técnica consome os insumos e calcula o custo real de cada unidade.", 6],
  ["f7", "10_f7", "As ordens de serviço ficam organizadas na agenda da semana de cada técnico.", 6],
  ["f8", "11_f8", "Distribua tarefas, acompanhe metas e mantenha toda a equipe alinhada.", 6],
  ["f9", "12_f9", "E os relatórios de vendas, clientes e produtos saem prontos, em Excel ou PDF.", 6],
  ["f10", "13_f10", "Tudo com segurança: dados isolados por empresa, permissões por papel, auditoria completa e respeito à LGPD.", 6],
  ["segments", "14_segments", "E o NEXORA já chega configurado para o seu segmento: comércio, serviços, indústria, clínicas, restaurantes, oficinas… e muito mais.", 7],
  ["plans", "15_plans", "Os planos começam em R$ 129 por mês, sem taxa de implantação. Pague por PIX, boleto ou cartão, e cancele quando quiser.", 7],
  ["cta", "16_cta", "Teste grátis por 14 dias. NEXORA: sua empresa em movimento.", 8],
];

const dur = (f) => existsSync(f) ? Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim()) : null;
let t = 0;
const sections = SCRIPT.map(([key, file, text, min]) => {
  const audio = join(dir, `${file}.mp3`);
  const d = dur(audio);
  const len = Math.max(min, (d ?? min - LEAD - TAIL) + LEAD + TAIL);
  const s = { key, start: +t.toFixed(3), dur: +len.toFixed(3), voiceAt: +(t + LEAD).toFixed(3), voiceDur: d, audio: d ? `${file}.mp3` : null, text };
  t += len;
  return s;
});
const out = { total: +(t + 1).toFixed(3), sections };
writeFileSync(new URL("../src/components/studio/timeline.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(`total ${out.total}s · faltando: ${sections.filter((s) => !s.audio).map((s) => s.key).join(", ") || "nenhum"}`);
