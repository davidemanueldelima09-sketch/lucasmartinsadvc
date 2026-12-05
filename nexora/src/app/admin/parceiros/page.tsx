import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { decidePartner, grantReferralReward, markCommissionPaid, resolvePayout, runPayoutsNow } from "@/lib/actions/admin";
import { PAYOUT_DAY, PAYOUT_HOLD_DAYS, payoutConfig } from "@/lib/billing/partner-payouts";
import { date, money } from "@/lib/utils/format";

export const metadata = { title: "Parceiros e indicações" };

const PAYOUT = { processing: ["Processando", "neutral"], sent: ["Enviado", "green"], failed: ["Recusado", "red"], unknown: ["Conferir no Asaas", "yellow"] } as const;
const PSTATUS = { pending: ["Pendente", "yellow"], approved: ["Aprovado", "green"], rejected: ["Recusado", "red"] } as const;

export default async function AdminPartners() {
  await requireSuperadmin();
  const db = createAdminClient();
  const cfg = payoutConfig();
  const [{ data: partners }, { data: commissions }, { data: rewards }, { data: payouts }] = await Promise.all([
    db.from("partners").select("user_id, name, document, pix_key, phone, status, commission_rate, created_at").order("created_at", { ascending: false }).limit(200),
    db.from("partner_commissions").select("id, partner_user_id, amount, base_value, status, created_at, partners(name, pix_key), referrals(organizations(name))").in("status", ["pending", "processing"]).order("created_at").limit(300),
    db.from("referrals").select("id, converted_at, organizations(name), referral_codes!inner(kind, organizations(name))").eq("reward_status", "pending").eq("referral_codes.kind", "customer").order("converted_at").limit(200),
    db.from("partner_payouts").select("id, amount, pix_key, status, asaas_transfer_id, error, created_at, partners(name)").order("created_at", { ascending: false }).limit(50),
  ]);
  const totals = new Map<string, number>();
  commissions?.forEach((c) => totals.set(c.partner_user_id, (totals.get(c.partner_user_id) ?? 0) + Number(c.amount)));

  return (
    <div className="space-y-4">
      <PageHeader title="Parceiros e indicações" description="Tudo roda sozinho: parceiros aprovados na hora, comissões pagas por PIX no dia 10 e mês grátis concedido automaticamente. Aqui você acompanha e pode intervir." />

      <Card className={cfg.enabled ? "border-success/40" : ""}>
        <CardBody className="flex flex-wrap items-center justify-between gap-4 pt-5">
          <div className="text-[13.5px] text-muted">
            <p className="font-medium text-foreground">Repasse automático via PIX (Asaas): {cfg.enabled ? <Badge tone="green" dot>Ligado</Badge> : <Badge dot>Desligado</Badge>}</p>
            <p className="mt-1">Aprovação automática no Asaas: ative “validação de saque via webhook” com a URL <code>/api/webhooks/asaas-transfer</code> e o token <code>ASAAS_TRANSFER_VALIDATION_TOKEN</code> — o NEXORA aprova só os repasses que ele mesmo criou. Transferências canceladas no Asaas voltam a “a pagar” sozinhas.</p>
            <p className="mt-1">Todo dia {PAYOUT_DAY}, as comissões com {PAYOUT_HOLD_DAYS}+ dias (passado o prazo de estorno) são pagas do saldo Asaas para a chave PIX de cada parceiro. Acima de {money(cfg.max)} por parceiro, aguarda você.</p>
            {!cfg.enabled && <p className="mt-1 text-[12.5px]">Para ligar: variável <code>PARTNER_PAYOUT_ENABLED=1</code> na Vercel.</p>}
          </div>
          <form action={runPayoutsNow}><Button type="submit" variant="outline">Pagar elegíveis agora</Button></form>
        </CardBody>
      </Card>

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
        <CardHeader title="Comissões a pagar" description={`Total: ${money([...totals.values()].reduce((a, b) => a + b, 0))}. Pagas automaticamente no dia ${PAYOUT_DAY}; se preferir, pague via PIX e marque como paga.`} />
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
                  <TD className="text-right">{c.status === "processing" ? <Badge>Em repasse</Badge> : <form action={markCommissionPaid}><input type="hidden" name="id" value={c.id} /><Button size="sm" variant="outline" type="submit">Marcar como paga</Button></form>}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhuma comissão pendente" />}
      </Card>

      <Card>
        <CardHeader title="Repasses PIX" description="Histórico das transferências. &quot;Conferir no Asaas&quot; = o Asaas não respondeu; veja no extrato se o PIX saiu e informe aqui." />
        {payouts?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Parceiro</TH><TH>Data</TH><TH>Valor</TH><TH>Situação</TH><TH /></TR></THead>
            <TBody>
              {payouts.map((p) => {
                const st = PAYOUT[p.status as keyof typeof PAYOUT];
                return (
                  <TR key={p.id}>
                    <TD className="text-[13px] font-medium">{p.partners?.name}<span className="block max-w-56 truncate text-[12px] font-normal text-muted">{p.pix_key}</span></TD>
                    <TD className="tabular text-[13px] text-muted">{date(p.created_at)}</TD>
                    <TD className="tabular text-[13px] font-medium">{money(p.amount)}</TD>
                    <TD><Badge tone={st[1]} dot>{st[0]}</Badge>{p.error && <span className="mt-0.5 block max-w-64 truncate text-[11.5px] text-muted">{p.error}</span>}{p.asaas_transfer_id && <span className="block font-mono text-[11px] text-subtle">{p.asaas_transfer_id}</span>}</TD>
                    <TD className="text-right">
                      {p.status === "unknown" && (
                        <div className="flex justify-end gap-1">
                          <form action={resolvePayout}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="sent" /><Button size="sm" type="submit">Saiu</Button></form>
                          <form action={resolvePayout}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="failed" /><Button size="sm" variant="ghost" type="submit">Não saiu</Button></form>
                        </div>
                      )}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhum repasse ainda" />}
      </Card>

      <Card>
        <CardHeader title="Mês grátis a conceder" description="Concedido automaticamente 8 dias após a indicada pagar (prazo de arrependimento). Use o botão só se quiser antecipar." />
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
