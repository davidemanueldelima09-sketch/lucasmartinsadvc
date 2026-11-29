import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { decidePartner, grantReferralReward, markCommissionPaid } from "@/lib/actions/admin";
import { date, money } from "@/lib/utils/format";

export const metadata = { title: "Parceiros e indicações" };

const PSTATUS = { pending: ["Pendente", "yellow"], approved: ["Aprovado", "green"], rejected: ["Recusado", "red"] } as const;

export default async function AdminPartners() {
  await requireSuperadmin();
  const db = createAdminClient();
  const [{ data: partners }, { data: commissions }, { data: rewards }] = await Promise.all([
    db.from("partners").select("user_id, name, document, pix_key, phone, status, commission_rate, created_at").order("created_at", { ascending: false }).limit(200),
    db.from("partner_commissions").select("id, partner_user_id, amount, base_value, created_at, partners(name, pix_key), referrals(organizations(name))").eq("status", "pending").order("created_at").limit(300),
    db.from("referrals").select("id, converted_at, organizations(name), referral_codes!inner(kind, organizations(name))").eq("reward_status", "pending").eq("referral_codes.kind", "customer").order("converted_at").limit(200),
  ]);
  const totals = new Map<string, number>();
  commissions?.forEach((c) => totals.set(c.partner_user_id, (totals.get(c.partner_user_id) ?? 0) + Number(c.amount)));

  return (
    <div className="space-y-4">
      <PageHeader title="Parceiros e indicações" description="Aprove parceiros, registre o pagamento das comissões (PIX feito por fora) e conceda o mês grátis de quem indicou." />

      <Card>
        <CardHeader title="Parceiros" description={`${partners?.filter((p) => p.status === "pending").length ?? 0} aguardando análise`} />
        {partners?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Parceiro</TH><TH>Documento</TH><TH>PIX</TH><TH>Desde</TH><TH>Status</TH><TH /></TR></THead>
            <TBody>
              {partners.map((p) => {
                const s = PSTATUS[p.status as keyof typeof PSTATUS];
                return (
                  <TR key={p.user_id}>
                    <TD className="text-[13px] font-medium">{p.name}<span className="block text-[12px] font-normal text-muted">{p.phone ?? "—"} · {Math.round(Number(p.commission_rate) * 100)}%</span></TD>
                    <TD className="tabular text-[13px]">{p.document}</TD>
                    <TD className="max-w-48 truncate text-[13px]">{p.pix_key}</TD>
                    <TD className="tabular text-[13px] text-muted">{date(p.created_at)}</TD>
                    <TD><Badge tone={s[1]} dot>{s[0]}</Badge></TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-1">
                        {p.status !== "approved" && <form action={decidePartner}><input type="hidden" name="user_id" value={p.user_id} /><input type="hidden" name="status" value="approved" /><Button size="sm" type="submit">Aprovar</Button></form>}
                        {p.status !== "rejected" && <form action={decidePartner}><input type="hidden" name="user_id" value={p.user_id} /><input type="hidden" name="status" value="rejected" /><Button size="sm" variant="ghost" type="submit">{p.status === "approved" ? "Encerrar" : "Recusar"}</Button></form>}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhum parceiro cadastrado" />}
      </Card>

      <Card>
        <CardHeader title="Comissões a pagar" description={`Total: ${money([...totals.values()].reduce((a, b) => a + b, 0))}. Pague via PIX e marque como paga.`} />
        {commissions?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Parceiro / PIX</TH><TH>Cliente</TH><TH>Data</TH><TH>Base</TH><TH>Comissão</TH><TH /></TR></THead>
            <TBody>
              {commissions.map((c) => (
                <TR key={c.id}>
                  <TD className="text-[13px] font-medium">{c.partners?.name}<span className="block max-w-56 truncate text-[12px] font-normal text-muted">{c.partners?.pix_key}</span></TD>
                  <TD className="text-[13px]">{c.referrals?.organizations?.name ?? "—"}</TD>
                  <TD className="tabular text-[13px] text-muted">{date(c.created_at)}</TD>
                  <TD className="tabular text-[13px]">{money(c.base_value)}</TD>
                  <TD className="tabular text-[13px] font-medium">{money(c.amount)}</TD>
                  <TD className="text-right"><form action={markCommissionPaid}><input type="hidden" name="id" value={c.id} /><Button size="sm" variant="outline" type="submit">Marcar como paga</Button></form></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhuma comissão pendente" />}
      </Card>

      <Card>
        <CardHeader title="Mês grátis a conceder" description="Clientes cuja indicação virou pagante. Conceder adia em 1 mês a próxima cobrança no Asaas (ou estende a avaliação)." />
        {rewards?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Quem indicou</TH><TH>Empresa indicada</TH><TH>Assinou em</TH><TH /></TR></THead>
            <TBody>
              {rewards.map((r) => (
                <TR key={r.id}>
                  <TD className="text-[13px] font-medium">{r.referral_codes.organizations?.name ?? "—"}</TD>
                  <TD className="text-[13px]">{r.organizations?.name ?? "—"}</TD>
                  <TD className="tabular text-[13px] text-muted">{r.converted_at ? date(r.converted_at) : "—"}</TD>
                  <TD className="text-right"><form action={grantReferralReward}><input type="hidden" name="id" value={r.id} /><Button size="sm" type="submit">Conceder mês grátis</Button></form></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhuma recompensa pendente" />}
      </Card>
    </div>
  );
}
