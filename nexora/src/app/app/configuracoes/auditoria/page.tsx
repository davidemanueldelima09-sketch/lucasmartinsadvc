import { redirect } from "next/navigation";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { dateTime } from "@/lib/utils/format";

export const metadata = { title: "Auditoria" };

const ACTIONS: Record<string, [string, BadgeTone]> = {
  insert: ["Criação", "green"], update: ["Alteração", "purple"], delete: ["Exclusão", "red"], login: ["Login", "neutral"],
  export: ["Exportação", "yellow"], admin: ["Admin", "dark"], billing: ["Cobrança", "pink"], ai: ["IA", "purple"], settings: ["Configuração", "neutral"],
};
const ENTITY: Record<string, string> = {
  customers: "Cliente", orders: "Pedido", quotes: "Orçamento", products: "Produto", financial_entries: "Lançamento", stock_movements: "Movimentação",
  organization_members: "Membro", organization_settings: "Preferências", organizations: "Empresa", organization_modules: "Módulos", purchase_orders: "Compra",
  production_orders: "Produção", service_orders: "OS", tasks: "Tarefa", employees: "Colaborador", opportunities: "Oportunidade", suppliers: "Fornecedor",
};

function summarize(changes: unknown): string {
  if (!changes || typeof changes !== "object") return "";
  const c = changes as Record<string, unknown>;
  if (c.new || c.old) {
    const row = (c.new ?? c.old) as Record<string, unknown>;
    return String(row.name ?? row.title ?? row.description ?? (row.number ? `#${row.number}` : ""));
  }
  return Object.keys(c).slice(0, 4).join(", ");
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ acao?: string; page?: string }> }) {
  const ctx = await requireOrg();
  if (!ctx.permissions.has("audit.read")) redirect("/app/configuracoes?erro=permissao");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let q = supabase.from("audit_logs").select("id, action, entity, entity_id, summary, changes, actor_id, created_at", { count: "exact" }).eq("organization_id", ctx.org.id);
  if (sp.acao && ACTIONS[sp.acao]) q = q.eq("action", sp.acao as "insert");
  const { data, count } = await q.order("created_at", { ascending: false }).range((page - 1) * 50, page * 50 - 1);
  const actors = [...new Set((data ?? []).map((d) => d.actor_id).filter(Boolean))] as string[];
  const { data: profiles } = actors.length ? await supabase.from("profiles").select("id, full_name, email").in("id", actors) : { data: [] };
  const who = new Map((profiles ?? []).map((p) => [p.id, p.full_name || p.email]));
  const pages = Math.max(1, Math.ceil((count ?? 0) / 50));

  return (
    <Card>
      <form className="flex items-center gap-2 border-b border-border p-3">
        <div className="w-52"><Select name="acao" defaultValue={sp.acao ?? ""} aria-label="Ação"><option value="">Todas as ações</option>{Object.entries(ACTIONS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</Select></div>
        <Button type="submit" variant="outline">Filtrar</Button>
        <span className="ml-auto text-[12.5px] text-muted tabular">{(count ?? 0).toLocaleString("pt-BR")} eventos</span>
      </form>
      {(data ?? []).length === 0 ? <EmptyState icon={<ScrollText />} title="Nenhum evento registrado" /> : (
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Quando</TH><TH>Quem</TH><TH>Ação</TH><TH>Registro</TH><TH>Detalhe</TH></TR></THead>
          <TBody>
            {(data ?? []).map((e) => {
              const [label, tone] = ACTIONS[e.action] ?? [e.action, "neutral" as BadgeTone];
              return (
                <TR key={e.id}>
                  <TD className="whitespace-nowrap text-[12.5px] text-muted tabular">{dateTime(e.created_at)}</TD>
                  <TD className="text-[13px]">{e.actor_id ? who.get(e.actor_id) ?? "Usuário removido" : "Sistema"}</TD>
                  <TD><Badge tone={tone}>{label}</Badge></TD>
                  <TD className="text-[13px]">{ENTITY[e.entity] ?? e.entity}</TD>
                  <TD className="max-w-md truncate text-[12.5px] text-muted">{e.summary ?? summarize(e.changes)}</TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
      {pages > 1 && (
        <div className="flex justify-end gap-2 border-t border-border p-3">
          {page > 1 && <Button asChild size="sm" variant="outline"><Link href={`?page=${page - 1}${sp.acao ? `&acao=${sp.acao}` : ""}`}>Anterior</Link></Button>}
          {page < pages && <Button asChild size="sm" variant="outline"><Link href={`?page=${page + 1}${sp.acao ? `&acao=${sp.acao}` : ""}`}>Próxima</Link></Button>}
        </div>
      )}
    </Card>
  );
}
