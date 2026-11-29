import { requireSuperadmin } from "@/lib/auth/superadmin";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { runExpiration } from "@/lib/actions/admin";
import { date, money } from "@/lib/utils/format";
import { AdminFilter, StatusBadge, SUB_BADGE } from "../ui";

export const metadata = { title: "Assinaturas e pagamentos" };

const TX: Record<string, [string, "green" | "yellow" | "red" | "neutral"]> = {
  pending: ["Pendente", "yellow"], confirmed: ["Confirmado", "green"], received: ["Recebido", "green"], overdue: ["Vencido", "red"],
  refunded: ["Estornado", "neutral"], refund_requested: ["Estorno solic.", "neutral"], chargeback: ["Chargeback", "red"], canceled: ["Cancelado", "neutral"], failed: ["Recusado", "red"],
};

export default async function Subs({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireSuperadmin();
  const { status } = await searchParams;
  const db = createAdminClient();
  let q = db.from("subscriptions").select("id, status, cycle, price, trial_ends_at, current_period_end, cancel_at_period_end, billing_type, organizations(id, name), plans(name)").order("created_at", { ascending: false }).limit(200);
  if (status && SUB_BADGE[status]) q = q.eq("status", status);
  const [{ data: subs }, { data: txs }] = await Promise.all([
    q,
    db.from("payment_transactions").select("id, asaas_payment_id, status, value, billing_type, due_date, paid_at, organizations(name)").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <div className="space-y-4">
      <PageHeader title="Assinaturas e pagamentos" description="Estados sincronizados pelos webhooks do Asaas."
        actions={<form action={runExpiration}><Button variant="outline" type="submit">Executar expiração agora</Button></form>} />
      <Card>
        <AdminFilter search={false} status={status} base="/admin/assinaturas" options={Object.entries(SUB_BADGE).map(([value, [label]]) => ({ value, label }))} />
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Empresa</TH><TH>Plano</TH><TH>Status</TH><TH>Ciclo</TH><TH>Meio</TH><TH>Vigência</TH><TH className="text-right">Valor</TH></TR></THead>
          <TBody>
            {(subs ?? []).map((s) => (
              <TR key={s.id}>
                <TD><Link className="text-[13.5px] font-medium hover:underline" href={`/admin/empresas/${s.organizations?.id}`}>{s.organizations?.name}</Link></TD>
                <TD className="text-[13px]">{s.plans?.name}</TD>
                <TD><StatusBadge map={SUB_BADGE} value={s.status} />{s.cancel_at_period_end && <span className="ml-1 text-[11.5px] text-muted">não renova</span>}</TD>
                <TD className="text-[13px]">{s.cycle === "yearly" ? "Anual" : "Mensal"}</TD>
                <TD className="text-[13px]">{s.billing_type ?? "—"}</TD>
                <TD className="tabular text-[13px] text-muted">{date(s.current_period_end ?? s.trial_ends_at)}</TD>
                <TD className="text-right tabular text-[13px]">{money(s.price)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
      <Card>
        <CardHeader title="Pagamentos recentes" />
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Empresa</TH><TH>Cobrança Asaas</TH><TH>Meio</TH><TH>Vencimento</TH><TH>Pago em</TH><TH>Status</TH><TH className="text-right">Valor</TH></TR></THead>
          <TBody>
            {(txs ?? []).map((t) => (
              <TR key={t.id}>
                <TD className="text-[13px]">{t.organizations?.name}</TD>
                <TD className="font-mono text-[11.5px] text-muted">{t.asaas_payment_id}</TD>
                <TD className="text-[13px]">{t.billing_type}</TD>
                <TD className="tabular text-[13px]">{date(t.due_date)}</TD>
                <TD className="tabular text-[13px]">{date(t.paid_at)}</TD>
                <TD><StatusBadge map={TX} value={t.status} /></TD>
                <TD className="text-right tabular text-[13px]">{money(t.value)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
