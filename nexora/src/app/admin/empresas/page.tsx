import { requireSuperadmin } from "@/lib/auth/superadmin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { date } from "@/lib/utils/format";
import { AdminFilter, StatusBadge, SUB_BADGE, clean } from "../ui";

export const metadata = { title: "Empresas" };

export default async function Orgs({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireSuperadmin();
  const { q, status } = await searchParams;
  let query = createAdminClient().from("organizations")
    .select("id, name, slug, status, created_at, segments(name), organization_members(count), subscriptions(status, created_at, plans(name))")
    .order("created_at", { ascending: false }).limit(200);
  const term = clean(q);
  if (term) query = query.or(`name.ilike.%${term}%,slug.ilike.%${term}%`);
  if (status === "active" || status === "suspended" || status === "canceled") query = query.eq("status", status);
  const { data } = await query;
  return (
    <>
      <PageHeader title="Empresas" description={`${data?.length ?? 0} organizações`} />
      <Card>
        <AdminFilter q={q} status={status} base="/admin/empresas" options={[{ value: "active", label: "Ativas" }, { value: "suspended", label: "Suspensas" }, { value: "canceled", label: "Canceladas" }]} />
        {data?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Empresa</TH><TH>Segmento</TH><TH>Plano</TH><TH>Assinatura</TH><TH className="text-right">Usuários</TH><TH>Criada</TH><TH>Status</TH></TR></THead>
            <TBody>
              {data.map((o) => {
                const sub = [...(o.subscriptions ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
                return (
                  <TR key={o.id}>
                    <TD><Link href={`/admin/empresas/${o.id}`} className="font-medium hover:underline">{o.name}</Link><span className="block font-mono text-[11.5px] text-subtle">{o.slug}</span></TD>
                    <TD className="text-[13px]">{o.segments?.name ?? "—"}</TD>
                    <TD className="text-[13px]">{sub?.plans?.name ?? "—"}</TD>
                    <TD><StatusBadge map={SUB_BADGE} value={sub?.status} /></TD>
                    <TD className="text-right tabular text-[13px]">{o.organization_members?.[0]?.count ?? 0}</TD>
                    <TD className="tabular text-[13px] text-muted">{date(o.created_at)}</TD>
                    <TD>{o.status === "active" ? <Badge tone="green" dot>Ativa</Badge> : <Badge tone="red" dot>{o.status === "suspended" ? "Suspensa" : "Cancelada"}</Badge>}</TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhuma empresa encontrada" />}
      </Card>
    </>
  );
}
