import { requireSuperadmin } from "@/lib/auth/superadmin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { dateTime } from "@/lib/utils/format";
import { AdminFilter } from "../ui";

export const metadata = { title: "Auditoria" };
const ACTIONS = ["insert", "update", "delete", "login", "export", "admin", "billing", "ai", "settings"];
const PAGE = 50;

export default async function Audit({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireSuperadmin();
  const { status, page } = await searchParams;
  const p = Math.max(1, Number(page) || 1);
  let q = createAdminClient().from("audit_logs").select("id, action, entity, entity_id, summary, ip, created_at, actor_id, organizations(name)", { count: "exact" })
    .order("created_at", { ascending: false }).range((p - 1) * PAGE, p * PAGE - 1);
  if (status && ACTIONS.includes(status)) q = q.eq("action", status);
  const { data, count } = await q;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (n: number) => `/admin/auditoria?page=${n}${status ? `&status=${status}` : ""}`;
  return (
    <>
      <PageHeader title="Auditoria global" description={`${(count ?? 0).toLocaleString("pt-BR")} eventos registrados`} />
      <Card>
        <AdminFilter search={false} status={status} base="/admin/auditoria" options={ACTIONS.map((a) => ({ value: a, label: a }))} />
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Quando</TH><TH>Ação</TH><TH>Empresa</TH><TH>Entidade</TH><TH>Resumo</TH><TH>IP</TH></TR></THead>
          <TBody>
            {(data ?? []).map((l) => (
              <TR key={l.id}>
                <TD className="whitespace-nowrap tabular text-[12.5px] text-muted">{dateTime(l.created_at)}</TD>
                <TD><Badge tone={l.action === "admin" ? "yellow" : l.action === "billing" ? "pink" : l.action === "delete" ? "red" : "neutral"}>{l.action}</Badge></TD>
                <TD className="text-[13px]">{l.organizations?.name ?? "—"}</TD>
                <TD className="font-mono text-[12px]">{l.entity}</TD>
                <TD className="max-w-md truncate text-[13px]" title={l.summary ?? ""}>{l.summary ?? "—"}</TD>
                <TD className="font-mono text-[11.5px] text-muted">{l.ip ? String(l.ip) : "—"}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-2.5 text-[12.5px] text-muted">
          {p > 1 && <Button asChild size="sm" variant="outline"><Link href={href(p - 1)}>Anterior</Link></Button>}
          <span className="tabular">{p} / {pages}</span>
          {p < pages && <Button asChild size="sm" variant="outline"><Link href={href(p + 1)}>Próxima</Link></Button>}
        </div>
      </Card>
    </>
  );
}
