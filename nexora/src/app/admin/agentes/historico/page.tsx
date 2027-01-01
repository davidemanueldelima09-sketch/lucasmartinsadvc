import Link from "next/link";
import { ArrowLeft, FileMinus2, FilePen, FilePlus2, FileSymlink } from "lucide-react";
import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { AGENTS, AGENT_BY_ID } from "@/lib/agents";
import { cn } from "@/lib/utils/cn";

export const metadata = { title: "Histórico dos agentes" };
export const dynamic = "force-dynamic";

const PAGE = 200;
const TIPO: Record<string, [string, BadgeTone]> = {
  inicio: ["Começou a trabalhar", "green"],
  fim: ["Foi descansar", "purple"],
  commit: ["Alterou arquivos", "dark"],
  adicionou: ["Adicionou", "green"],
  editou: ["Editou", "yellow"],
  excluiu: ["Excluiu", "red"],
  banco: ["Banco de dados", "pink"],
  publicou: ["Publicou o site", "pink"],
  erro: ["Erro", "red"],
  nota: ["Anotação", "neutral"],
};

type Row = { id: number; agent_id: string; tipo: string; texto: string; ref: string | null; detalhes: Record<string, unknown> | null; created_at: string };
type CommitDetails = { adicionados?: string[]; editados?: string[]; excluidos?: string[]; renomeados?: string[] };

const tz = "America/Fortaleza";
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: tz });
const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", timeZone: tz });
const quando = (iso?: string) => (iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: tz }) : "—");
/** Início da janela do resumo (7 dias). */
function weekAgoIso() {
  return new Date(Date.now() - 7 * 864e5).toISOString();
}
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function Files({ d }: { d: CommitDetails }) {
  const groups = [
    { k: "adicionados", label: "Adicionou", icon: <FilePlus2 className="size-3.5 text-success" /> },
    { k: "editados", label: "Editou", icon: <FilePen className="size-3.5 text-warning-ink" /> },
    { k: "excluidos", label: "Excluiu", icon: <FileMinus2 className="size-3.5 text-danger" /> },
    { k: "renomeados", label: "Renomeou", icon: <FileSymlink className="size-3.5 text-ai-ink" /> },
  ] as const;
  const counts = groups.map((g) => list(d[g.k]).length);
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return null;
  return (
    <details className="mt-1.5 text-[12.5px]">
      <summary className="cursor-pointer select-none text-muted hover:text-foreground">
        {groups.map((g, i) => (counts[i] ? `${g.label.toLowerCase()} ${counts[i]}` : null)).filter(Boolean).join(" · ")} — ver arquivos
      </summary>
      <div className="mt-2 space-y-2">
        {groups.map((g) => {
          const files = list(d[g.k]);
          if (!files.length) return null;
          return (
            <div key={g.k}>
              <p className="mb-1 font-medium">{g.label} ({files.length})</p>
              <ul className="space-y-0.5">
                {files.slice(0, 200).map((f) => (
                  <li key={f} className="flex min-w-0 items-center gap-1.5 font-mono text-[11.5px]">{g.icon}<span className="truncate">{f}</span></li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </details>
  );
}

export default async function AgentHistory({ searchParams }: { searchParams: Promise<{ agente?: string; antes?: string }> }) {
  await requireSuperadmin();
  const sp = await searchParams;
  const agente = sp.agente && AGENT_BY_ID.has(sp.agente) ? sp.agente : undefined;
  const antes = Number(sp.antes) > 0 ? Number(sp.antes) : undefined;
  const db = createAdminClient();

  let q = db.from("agent_log").select("id, agent_id, tipo, texto, ref, detalhes, created_at").order("id", { ascending: false }).limit(PAGE);
  if (agente) q = q.eq("agent_id", agente);
  if (antes) q = q.lt("id", antes);
  const since = weekAgoIso();
  const [{ data }, { data: week }] = await Promise.all([
    q,
    db.from("agent_log").select("agent_id, tipo, detalhes, created_at").gte("created_at", since).in("tipo", ["inicio", "fim"]).order("created_at", { ascending: false }).limit(2000),
  ]);
  const rows = (data ?? []) as Row[];

  // Resumo por agente (últimos 7 dias)
  const summary = AGENTS.map((a) => {
    const mine = (week ?? []).filter((r) => r.agent_id === a.id);
    const ini = mine.find((r) => r.tipo === "inicio");
    const fims = mine.filter((r) => r.tipo === "fim");
    const sum = (k: string) => fims.reduce((n, r) => n + Number((r.detalhes as Record<string, unknown> | null)?.[k] ?? 0), 0);
    return { a, ini: ini?.created_at, fim: fims[0]?.created_at, turnos: mine.filter((r) => r.tipo === "inicio").length, add: sum("adicionados"), edit: sum("editados"), del: sum("excluidos") };
  });

  // Agrupa por dia
  const days: { label: string; items: Row[] }[] = [];
  for (const r of rows) {
    const label = dia(r.created_at);
    const last = days[days.length - 1];
    if (last?.label === label) last.items.push(r);
    else days.push({ label, items: [r] });
  }
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries(o).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  return (
    <>
      <PageHeader
        title="Histórico dos agentes"
        description="Quando cada agente começou a trabalhar, quando foi descansar e tudo o que adicionou, editou ou excluiu."
        actions={<Button asChild variant="outline"><Link href="/admin/agentes"><ArrowLeft /> Sede 3D</Link></Button>}
      />

      <nav className="mb-5 flex flex-wrap gap-1.5" aria-label="Filtrar por agente">
        <Link href="/admin/agentes/historico" aria-current={!agente ? "page" : undefined}
          className={cn("rounded-full border px-3 py-1.5 text-[13px] font-medium", !agente ? "border-foreground bg-foreground text-background" : "border-border hover:border-border-strong")}>Todos</Link>
        {AGENTS.map((a) => (
          <Link key={a.id} href={`/admin/agentes/historico${qs({ agente: a.id })}`} aria-current={agente === a.id ? "page" : undefined}
            className={cn("rounded-full border px-3 py-1.5 text-[13px] font-medium", agente === a.id ? "border-foreground bg-foreground text-background" : "border-border hover:border-border-strong")}>
            {a.emoji} {a.short}
          </Link>
        ))}
      </nav>

      {!agente && (
        <Card className="mb-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <caption className="px-5 pt-4 text-left text-[14px] font-semibold">Resumo dos últimos 7 dias</caption>
            <thead>
              <tr className="border-b border-border text-left text-[12px] text-muted">
                <th className="px-5 py-2.5 font-medium">Agente</th>
                <th className="px-3 py-2.5 font-medium">Último início</th>
                <th className="px-3 py-2.5 font-medium">Último descanso</th>
                <th className="px-3 py-2.5 text-right font-medium">Turnos</th>
                <th className="px-3 py-2.5 text-right font-medium">Arquivos adicionados</th>
                <th className="px-3 py-2.5 text-right font-medium">Editados</th>
                <th className="px-5 py-2.5 text-right font-medium">Excluídos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular">
              {summary.map((s) => (
                <tr key={s.a.id}>
                  <td className="px-5 py-2.5"><Link className="font-medium hover:underline" href={`/admin/agentes/historico${qs({ agente: s.a.id })}`}>{s.a.emoji} {s.a.short}</Link></td>
                  <td className="px-3 py-2.5">{quando(s.ini)}</td>
                  <td className="px-3 py-2.5">{quando(s.fim)}</td>
                  <td className="px-3 py-2.5 text-right">{s.turnos}</td>
                  <td className={cn("px-3 py-2.5 text-right", s.add && "text-success")}>{s.add ? `+${s.add}` : "0"}</td>
                  <td className="px-3 py-2.5 text-right">{s.edit}</td>
                  <td className={cn("px-5 py-2.5 text-right", s.del && "text-danger")}>{s.del ? `−${s.del}` : "0"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {days.length ? (
        <div className="space-y-6">
          {days.map((d) => (
            <section key={d.label}>
              <h2 className="mb-2 text-[13px] font-semibold text-muted first-letter:uppercase">{d.label}</h2>
              <Card>
                <ol className="divide-y divide-border">
                  {d.items.map((r) => {
                    const a = AGENT_BY_ID.get(r.agent_id);
                    const [label, tone] = TIPO[r.tipo] ?? [r.tipo, "neutral"];
                    return (
                      <li key={r.id} className="grid grid-cols-[3.25rem_1fr] gap-x-3 px-5 py-3 sm:grid-cols-[3.25rem_9rem_1fr]">
                        <time dateTime={r.created_at} className="pt-0.5 font-mono text-[12.5px] text-muted tabular">{hora(r.created_at)}</time>
                        <span className="min-w-0 truncate text-[13px] font-medium">{a ? `${a.emoji} ${a.short}` : r.agent_id}</span>
                        <div className="col-span-2 min-w-0 sm:col-span-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={tone}>{label}</Badge>
                            <span className="min-w-0 text-[13.5px]">{r.texto}</span>
                            {r.ref && r.tipo === "commit" && <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px]">{r.ref.slice(0, 7)}</code>}
                          </div>
                          {r.tipo === "commit" && r.detalhes && <Files d={r.detalhes as CommitDetails} />}
                          {r.tipo === "fim" && r.detalhes && Number((r.detalhes as Record<string, unknown>).commits) > 0 && (
                            <p className="mt-1 text-[12.5px] text-muted">
                              No turno: {String((r.detalhes as Record<string, unknown>).commits)} commit(s) ·{" "}
                              +{String((r.detalhes as Record<string, unknown>).adicionados ?? 0)} adicionados · {String((r.detalhes as Record<string, unknown>).editados ?? 0)} editados · −{String((r.detalhes as Record<string, unknown>).excluidos ?? 0)} excluídos
                            </p>
                          )}
                          {r.detalhes && !["commit", "fim"].includes(r.tipo) && (
                            <pre className="mt-1.5 max-h-40 overflow-auto rounded-md bg-surface-2 p-2 text-[11.5px]">{JSON.stringify(r.detalhes, null, 2)}</pre>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Card>
            </section>
          ))}
          {rows.length === PAGE && (
            <div className="flex justify-center">
              <Button asChild variant="outline"><Link href={`/admin/agentes/historico${qs({ agente, antes: String(rows[rows.length - 1].id) })}`}>Ver mais antigos</Link></Button>
            </div>
          )}
        </div>
      ) : (
        <Card><EmptyState title="Nenhum registro ainda" description="Os eventos aparecem aqui assim que os agentes começarem a trabalhar." className="py-14" /></Card>
      )}
    </>
  );
}
