import { Gift, Handshake } from "lucide-react";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { REFERRAL_RULES, referralLink } from "@/lib/referral";
import { ShareLink } from "@/components/referral/share-link";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { date } from "@/lib/utils/format";

export const metadata = { title: "Indique e ganhe" };

const STATUS = { trial: ["Em avaliação", "neutral"], converted: ["Assinou", "green"], canceled: ["Cancelada", "red"] } as const;
const REWARD = { none: null, pending: ["Mês grátis a liberar", "yellow"], granted: ["Mês grátis concedido", "pink"] } as const;

export default async function ReferralsPage() {
  const ctx = await requirePermission("billing.read");
  const supabase = await createClient();
  const { data: code, error } = await supabase.rpc("my_referral_code", { p_org: ctx.org.id });
  const { data: rows } = await supabase.from("referrals")
    .select("id, status, reward_status, created_at, referral_codes!inner(organization_id)")
    .eq("referral_codes.organization_id", ctx.org.id).order("created_at", { ascending: false });
  const link = code ? referralLink(code) : null;
  const converted = rows?.filter((r) => r.status === "converted").length ?? 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Card>
          <CardHeader title="Seu link de indicação"
            description={`Quem criar uma empresa pelo seu link ganha ${REFERRAL_RULES.referredExtraDays} dias a mais de teste grátis. Quando ela assinar, ${ctx.org.name} ganha ${REFERRAL_RULES.customerRewardMonths} mês grátis.`} />
          <CardBody>
            {link ? <ShareLink link={link} message="Uso o NEXORA para gestão da empresa e recomendo. Pelo meu link você ganha 7 dias a mais de teste grátis:" />
              : <p className="text-[13px] text-danger">{error ? "Não foi possível gerar seu link agora. Tente novamente." : "Link indisponível."}</p>}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Suas indicações" description={`${rows?.length ?? 0} indicadas · ${converted} assinaram`} />
          {rows?.length ? (
            <Table>
              <THead><TR className="hover:bg-transparent"><TH>Indicação</TH><TH>Data</TH><TH>Situação</TH><TH>Sua recompensa</TH></TR></THead>
              <TBody>
                {rows.map((r, i) => {
                  const s = STATUS[r.status as keyof typeof STATUS];
                  const w = REWARD[r.reward_status as keyof typeof REWARD];
                  return (
                    <TR key={r.id}>
                      <TD className="text-[13px] font-medium">Empresa indicada #{rows.length - i}</TD>
                      <TD className="tabular text-[13px] text-muted">{date(r.created_at)}</TD>
                      <TD><Badge tone={s[1]} dot>{s[0]}</Badge></TD>
                      <TD>{w ? <Badge tone={w[1]}>{w[0]}</Badge> : <span className="text-[12.5px] text-subtle">Quando assinar</span>}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          ) : <EmptyState icon={<Gift />} title="Nenhuma indicação ainda" description="Envie seu link para outras empresas. Por privacidade, mostramos apenas a situação de cada indicação." />}
        </Card>
      </div>
      <div className="space-y-4">
        <Card className="h-fit">
          <CardBody className="space-y-3 pt-5 text-[13px] leading-relaxed text-muted">
            <p className="flex items-center gap-2 font-medium text-foreground"><Gift className="size-4 text-primary" /> Como funciona</p>
            <p>1. Envie o link. 2. A empresa cria a conta por ele e ganha {REFERRAL_RULES.referredExtraDays} dias a mais de teste. 3. No primeiro pagamento confirmado, você ganha {REFERRAL_RULES.customerRewardMonths} mês grátis: o próximo vencimento é adiado (ou a avaliação, se ainda estiver nela).</p>
            <p>Não vale indicar a própria empresa ou outra criada por você. Indicações são analisadas antes da liberação.</p>
          </CardBody>
        </Card>
        <Card className="h-fit">
          <CardBody className="space-y-2 pt-5 text-[13px] leading-relaxed text-muted">
            <p className="flex items-center gap-2 font-medium text-foreground"><Handshake className="size-4 text-ai" /> É contador ou consultor?</p>
            <p>Parceiros aprovados recebem {REFERRAL_RULES.partnerCommissionPct}% de cada pagamento dos clientes indicados, todo mês.</p>
            <Link href="/parceiros" className="font-medium text-primary-ink underline">Conheça o programa de parceiros</Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
