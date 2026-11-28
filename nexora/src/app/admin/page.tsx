import { requireSuperadmin } from "@/lib/auth/superadmin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Kpi } from "@/components/app/kpi";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { money, number, percent, relativeTime } from "@/lib/utils/format";
import { saasMetrics } from "./metrics";
import { OrgsChart } from "./orgs-chart";

export const metadata = { title: "Visão geral" };

export default async function AdminHome() {
  await requireSuperadmin();
  const m = await saasMetrics();
  const { data: recent } = await createAdminClient().from("organizations").select("id, name, slug, created_at, status, segments(name)").order("created_at", { ascending: false }).limit(8);
  return (
    <div className="space-y-6">
      <PageHeader title="Visão geral da plataforma" description="Receita recorrente, base de clientes e saúde da operação." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="MRR" value={money(m.mrr)} hint="assinaturas pagas (anual ÷ 12)" href="/admin/assinaturas" />
        <Kpi label="ARR" value={money(m.arr)} hint="MRR × 12" />
        <Kpi label="Churn (30 dias)" value={percent(m.churn30)} hint={`${m.canceled30} cancelamento${m.canceled30 === 1 ? "" : "s"}`} tone={m.churn30 > 0.05 ? "danger" : undefined} />
        <Kpi label="Inadimplência" value={money(m.overdueAmount)} hint={`${m.pastDue} assinatura${m.pastDue === 1 ? "" : "s"} em atraso`} tone={m.pastDue ? "warning" : undefined} href="/admin/assinaturas?status=past_due" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Assinaturas ativas" value={number(m.active)} hint={`${m.pending} aguardando pagamento`} />
        <Kpi label="Em avaliação" value={number(m.trialing)} hint="trial de 14 dias" />
        <Kpi label="Empresas / usuários" value={`${number(m.orgsTotal)} / ${number(m.usersTotal)}`} href="/admin/empresas" />
        <Kpi label="Tokens de IA no mês" value={number(m.aiTokensMonth)} tone="ai" hint={`${number(m.aiMessagesMonth)} respostas`} href="/admin/ia" />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Novas empresas" description="Últimos 6 meses" />
          <CardBody><OrgsChart data={m.newOrgsByMonth} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Cadastros recentes" />
          <ul className="divide-y divide-border border-t border-border">
            {(recent ?? []).map((o) => (
              <li key={o.id}>
                <Link href={`/admin/empresas/${o.id}`} className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-surface-2/60">
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium">{o.name}</span>
                    <span className="block text-[12px] text-muted">{o.segments?.name ?? "—"} · {relativeTime(o.created_at)}</span>
                  </span>
                  {o.status !== "active" && <Badge tone="red">{o.status === "suspended" ? "Suspensa" : "Cancelada"}</Badge>}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
