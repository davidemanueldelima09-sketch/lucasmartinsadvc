import { requireSuperadmin } from "@/lib/auth/superadmin";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ConfirmButton } from "@/components/resource/delete-button";
import { setOrganizationStatus } from "@/lib/actions/admin";
import { ROLE_LABEL, type Role } from "@/lib/auth/permissions";
import { date, dateTime, formatDocument, money } from "@/lib/utils/format";
import { StatusBadge, SUB_BADGE } from "../../ui";

export default async function OrgDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperadmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("*, segments(name)").eq("id", id).maybeSingle();
  if (!org) notFound();
  const [{ data: members }, { data: subs }, { data: mods }, { data: txs }, { data: logs }] = await Promise.all([
    db.from("organization_members").select("user_id, role, status, created_at").eq("organization_id", id),
    db.from("subscriptions").select("id, status, cycle, price, trial_ends_at, current_period_end, asaas_subscription_id, created_at, plans(name)").eq("organization_id", id).order("created_at", { ascending: false }),
    db.from("organization_modules").select("enabled, source, modules(name, key)").eq("organization_id", id),
    db.from("payment_transactions").select("id, status, value, due_date, billing_type").eq("organization_id", id).order("created_at", { ascending: false }).limit(10),
    db.from("audit_logs").select("id, action, entity, summary, created_at").eq("organization_id", id).order("created_at", { ascending: false }).limit(12),
  ]);
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await db.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const pmap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const suspended = org.status === "suspended";

  return (
    <div className="space-y-4">
      <PageHeader
        title={org.name}
        description={`${org.slug} · ${org.segments?.name ?? "sem segmento"} · criada em ${date(org.created_at)}`}
        breadcrumbs={[{ label: "Empresas", href: "/admin/empresas" }, { label: org.name }]}
        actions={org.status !== "canceled" ? (
          <ConfirmButton action={setOrganizationStatus} hidden={{ id, status: suspended ? "active" : "suspended" }}
            label={suspended ? "Reativar empresa" : "Suspender empresa"} title={suspended ? "Reativar empresa?" : "Suspender empresa?"}
            description={suspended ? "Os usuários voltam a ter acesso imediatamente." : "Todos os usuários perdem acesso de escrita até a reativação. A ação fica registrada na auditoria."}
            confirmLabel={suspended ? "Reativar" : "Suspender"} variant={suspended ? "primary" : "danger"} triggerVariant={suspended ? "primary" : "outline"} icon={null} />
        ) : undefined}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Dados" />
          <CardBody className="space-y-2 text-[13px]">
            <p className="flex justify-between"><span className="text-muted">Status</span>{org.status === "active" ? <Badge tone="green" dot>Ativa</Badge> : <Badge tone="red" dot>{org.status}</Badge>}</p>
            <p className="flex justify-between"><span className="text-muted">Documento</span><span className="tabular">{formatDocument(org.document)}</span></p>
            <p className="flex justify-between"><span className="text-muted">Onboarding</span><span>{org.onboarding_completed_at ? date(org.onboarding_completed_at) : "pendente"}</span></p>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Assinaturas" />
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Plano</TH><TH>Status</TH><TH>Ciclo</TH><TH>Período até</TH><TH>Asaas</TH><TH className="text-right">Valor</TH></TR></THead>
            <TBody>
              {(subs ?? []).map((s) => (
                <TR key={s.id}>
                  <TD className="text-[13px] font-medium">{s.plans?.name}</TD>
                  <TD><StatusBadge map={SUB_BADGE} value={s.status} /></TD>
                  <TD className="text-[13px]">{s.cycle === "yearly" ? "Anual" : "Mensal"}</TD>
                  <TD className="tabular text-[13px]">{date(s.current_period_end ?? s.trial_ends_at)}</TD>
                  <TD className="font-mono text-[11.5px] text-muted">{s.asaas_subscription_id ?? "—"}</TD>
                  <TD className="text-right tabular text-[13px]">{money(s.price)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={`Membros (${members?.length ?? 0})`} />
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Nome</TH><TH>Papel</TH><TH>Desde</TH></TR></THead>
            <TBody>
              {(members ?? []).map((m) => (
                <TR key={m.user_id}>
                  <TD className="text-[13px]"><span className="font-medium">{pmap.get(m.user_id)?.full_name || "—"}</span><span className="block text-[12px] text-muted">{pmap.get(m.user_id)?.email}</span></TD>
                  <TD className="text-[13px]">{ROLE_LABEL[m.role as Role]}</TD>
                  <TD className="tabular text-[13px] text-muted">{date(m.created_at)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Módulos ativos" />
          <CardBody className="flex flex-wrap gap-1.5">
            {(mods ?? []).filter((m) => m.enabled).map((m) => <Badge key={m.modules?.key} tone={m.source === "essential" ? "pink" : "neutral"}>{m.modules?.name}</Badge>)}
          </CardBody>
          <CardHeader title="Últimos pagamentos" className="border-t border-border pt-4" />
          <ul className="divide-y divide-border border-t border-border">
            {(txs ?? []).length === 0 && <li className="px-5 py-4 text-[13px] text-muted">Nenhum pagamento.</li>}
            {(txs ?? []).map((t) => (
              <li key={t.id} className="flex justify-between px-5 py-2.5 text-[13px]"><span>{date(t.due_date)} · {t.billing_type} · {t.status}</span><span className="tabular">{money(t.value)}</span></li>
            ))}
          </ul>
        </Card>
      </div>
      <Card>
        <CardHeader title="Auditoria recente" />
        <ul className="divide-y divide-border border-t border-border">
          {(logs ?? []).map((l) => (
            <li key={l.id} className="flex gap-3 px-5 py-2.5 text-[13px]"><Badge>{l.action}</Badge><span className="flex-1 truncate">{l.summary ?? l.entity}</span><span className="tabular text-muted">{dateTime(l.created_at)}</span></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
