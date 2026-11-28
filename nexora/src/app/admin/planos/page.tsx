import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/input";
import { updatePlan } from "@/lib/actions/admin";

export const metadata = { title: "Planos" };

export default async function Plans() {
  await requireSuperadmin();
  const { data } = await createAdminClient().from("plans").select("*").order("rank");
  return (
    <>
      <PageHeader title="Planos" description="Alterações valem para novas contratações; assinaturas existentes mantêm o valor até um upgrade/downgrade." />
      <div className="grid gap-4 xl:grid-cols-3">
        {(data ?? []).map((p) => (
          <Card key={p.id}>
            <CardHeader title={`${p.name} · nível ${p.rank}`} description={p.description} />
            <CardBody>
              <form action={updatePlan} className="grid grid-cols-2 gap-4">
                <input type="hidden" name="id" value={p.id} />
                <Field label="Mensal (R$)" htmlFor={`pm-${p.id}`}><Input id={`pm-${p.id}`} name="price_monthly" defaultValue={Number(p.price_monthly).toFixed(2)} inputMode="decimal" className="tabular" /></Field>
                <Field label="Anual (R$)" htmlFor={`py-${p.id}`}><Input id={`py-${p.id}`} name="price_yearly" defaultValue={Number(p.price_yearly).toFixed(2)} inputMode="decimal" className="tabular" /></Field>
                <Field label="Máx. usuários" htmlFor={`mu-${p.id}`}><Input id={`mu-${p.id}`} name="max_users" defaultValue={p.max_users} inputMode="numeric" /></Field>
                <Field label="Mensagens IA/mês" htmlFor={`ai-${p.id}`}><Input id={`ai-${p.id}`} name="ai_messages_month" defaultValue={p.ai_messages_month} inputMode="numeric" /></Field>
                <Field label="Dias de avaliação" htmlFor={`td-${p.id}`}><Input id={`td-${p.id}`} name="trial_days" defaultValue={p.trial_days} inputMode="numeric" /></Field>
                <div className="flex flex-col justify-end gap-2 text-[13px]">
                  <label className="flex items-center gap-2"><Checkbox name="is_active" defaultChecked={p.is_active} /> Ativo</label>
                  <label className="flex items-center gap-2"><Checkbox name="is_public" defaultChecked={p.is_public} /> Público</label>
                </div>
                <div className="col-span-2 flex justify-end border-t border-border pt-4"><Button type="submit">Salvar {p.name}</Button></div>
              </form>
            </CardBody>
          </Card>
        ))}
      </div>
    </>
  );
}
