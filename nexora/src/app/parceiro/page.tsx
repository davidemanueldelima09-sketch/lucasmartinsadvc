import { Clock, Handshake, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { REFERRAL_RULES, referralLink } from "@/lib/referral";
import { PartnerForm } from "@/components/referral/partner-form";
import { ShareLink } from "@/components/referral/share-link";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { date, money } from "@/lib/utils/format";

export const metadata = { title: "Painel do parceiro" };

const COMMISSION = { pending: ["A pagar", "yellow"], processing: ["Em pagamento", "neutral"], paid: ["Paga", "green"], canceled: ["Cancelada (estorno)", "red"] } as const;

export default async function PartnerPanel() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: partner } = await supabase.from("partners").select("name, status, phone, commission_rate").eq("user_id", user.id).maybeSingle();

  const head = (
    <div className="mb-8">
      <p className="flex items-center gap-2 text-[13px] font-medium text-primary-ink"><Handshake className="size-4" /> Programa de parceiros</p>
      <h1 className="mt-2 font-display text-[30px] font-bold tracking-[-0.03em]">{partner?.status === "approved" ? `Olá, ${partner.name}` : "Seja parceiro NEXORA"}</h1>
      <p className="mt-1 text-[14px] text-muted">{REFERRAL_RULES.partnerCommissionPct}% de cada pagamento dos clientes que você indicar, todos os meses, enquanto eles forem assinantes.</p>
    </div>
  );

  if (!partner || partner.status === "rejected") {
    return (
      <>
        {head}
        {partner?.status === "rejected" && (
          <p className="mb-4 flex items-center gap-2 rounded-lg bg-danger-soft px-4 py-3 text-[13.5px] text-danger"><XCircle className="size-4" /> Seu cadastro anterior não foi aprovado. Revise os dados e envie novamente.</p>
        )}
        <Card><CardHeader title="Cadastro" description="Aprovação na hora: seu link aparece assim que você enviar." /><CardBody><PartnerForm defaults={{ name: partner?.name, phone: partner?.phone ?? undefined }} /></CardBody></Card>
      </>
    );
  }

  if (partner.status === "pending") {
    return (
      <>
        {head}
        <Card><CardBody className="flex items-start gap-3 pt-5 text-[14px] text-muted">
          <Clock className="mt-0.5 size-5 shrink-0 text-ai" />
          <p><strong className="text-foreground">Cadastro em análise.</strong> Como sua parceria tinha sido encerrada, este novo pedido passa por análise manual.</p>
        </CardBody></Card>
      </>
    );
  }

  const [{ data: code }, { data: commissions }, { count: clients }] = await Promise.all([
    supabase.rpc("my_partner_code"),
    supabase.from("partner_commissions").select("id, amount, base_value, status, created_at, paid_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("referrals").select("id, referral_codes!inner(owner_user_id, kind)", { count: "exact", head: true }).eq("referral_codes.owner_user_id", user.id).eq("referral_codes.kind", "partner"),
  ]);
  const sum = (s: string) => (commissions ?? []).filter((c) => c.status === s).reduce((a, c) => a + Number(c.amount), 0);

  return (
    <>
      {head}
      <div className="grid gap-3 sm:grid-cols-3">
        {[["Clientes indicados", String(clients ?? 0)], ["A receber", money(sum("pending"))], ["Já recebido", money(sum("paid"))]].map(([l, v]) => (
          <Card key={l}><CardBody className="pt-5"><p className="text-[12.5px] text-muted">{l}</p><p className="mt-1 tabular text-[24px] font-semibold">{v}</p></CardBody></Card>
        ))}
      </div>
      <Card className="mt-4">
        <CardHeader title="Seu link de parceiro" description={`Empresas que criarem conta por ele ganham ${REFERRAL_RULES.referredExtraDays} dias a mais de teste grátis.`} />
        <CardBody>{code ? <ShareLink link={referralLink(code)} message="Recomendo o NEXORA para a gestão da sua empresa. Pelo meu link você ganha 7 dias a mais de teste grátis:" /> : <p className="text-[13px] text-danger">Não foi possível gerar o link agora.</p>}</CardBody>
      </Card>
      <Card className="mt-4">
        <CardHeader title="Comissões" description="Geradas a cada pagamento confirmado. Depois de 30 dias (prazo de estorno), caem na sua chave PIX no dia 10. Estornos cancelam a comissão. Chave PIX nova ou trocada só recebe após 7 dias." />
        {commissions?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Data</TH><TH>Pagamento do cliente</TH><TH>Comissão</TH><TH>Situação</TH></TR></THead>
            <TBody>
              {commissions.map((c) => {
                const s = COMMISSION[c.status as keyof typeof COMMISSION];
                return (
                  <TR key={c.id}>
                    <TD className="tabular text-[13px] text-muted">{date(c.created_at)}</TD>
                    <TD className="tabular text-[13px]">{money(c.base_value)}</TD>
                    <TD className="tabular text-[13px] font-medium">{money(c.amount)}</TD>
                    <TD><Badge tone={s[1]} dot>{s[0]}{c.paid_at ? ` em ${date(c.paid_at)}` : ""}</Badge></TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        ) : <EmptyState icon={<Handshake />} title="Nenhuma comissão ainda" description="Quando um cliente indicado pagar, a comissão aparece aqui." />}
      </Card>
    </>
  );
}
