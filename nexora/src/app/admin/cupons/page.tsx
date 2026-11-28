import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { createCoupon, toggleCoupon } from "@/lib/actions/admin";
import { date, money } from "@/lib/utils/format";

export const metadata = { title: "Cupons" };

export default async function Coupons() {
  await requireSuperadmin();
  const { data } = await createAdminClient().from("coupons").select("*").order("created_at", { ascending: false });
  return (
    <div className="space-y-4">
      <PageHeader title="Cupons" description="Descontos aplicados na contratação. O resgate é atômico e respeita o limite de usos." />
      <Card>
        <CardHeader title="Novo cupom" />
        <CardBody>
          <form action={createCoupon} className="grid gap-4 sm:grid-cols-6">
            <Field label="Código" htmlFor="code" className="sm:col-span-2" required><Input id="code" name="code" placeholder="LANCAMENTO20" className="uppercase" required /></Field>
            <Field label="Tipo" htmlFor="kind"><Select id="kind" name="kind"><option value="percent">% de desconto</option><option value="amount">Valor fixo (R$)</option></Select></Field>
            <Field label="Valor" htmlFor="value" required><Input id="value" name="value" inputMode="decimal" required /></Field>
            <Field label="Limite de usos" htmlFor="max_redemptions"><Input id="max_redemptions" name="max_redemptions" inputMode="numeric" placeholder="Ilimitado" /></Field>
            <Field label="Válido até" htmlFor="valid_until"><Input id="valid_until" name="valid_until" type="date" /></Field>
            <Field label="Descrição interna" htmlFor="description" className="sm:col-span-5"><Input id="description" name="description" maxLength={200} /></Field>
            <div className="flex items-end"><Button type="submit" className="w-full">Criar cupom</Button></div>
          </form>
        </CardBody>
      </Card>
      <Card>
        {data?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Código</TH><TH>Desconto</TH><TH>Usos</TH><TH>Validade</TH><TH>Status</TH><TH /></TR></THead>
            <TBody>
              {data.map((c) => (
                <TR key={c.id}>
                  <TD className="font-mono text-[13px] font-medium">{c.code}<span className="block font-sans text-[12px] font-normal text-muted">{c.description}</span></TD>
                  <TD className="text-[13px]">{c.percent_off ? `${c.percent_off}%` : money(c.amount_off)}</TD>
                  <TD className="tabular text-[13px]">{c.redemptions}{c.max_redemptions ? ` / ${c.max_redemptions}` : ""}</TD>
                  <TD className="tabular text-[13px] text-muted">{c.valid_until ? date(c.valid_until) : "Sem prazo"}</TD>
                  <TD>{c.is_active ? <Badge tone="green" dot>Ativo</Badge> : <Badge dot>Inativo</Badge>}</TD>
                  <TD className="text-right">
                    <form action={toggleCoupon}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={String(!c.is_active)} />
                      <Button size="sm" variant="ghost" type="submit">{c.is_active ? "Desativar" : "Reativar"}</Button></form>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhum cupom criado" />}
      </Card>
    </div>
  );
}
