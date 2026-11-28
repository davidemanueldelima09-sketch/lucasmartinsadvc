import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { updateOrganization } from "@/lib/actions/settings";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/input";
import { formatDocument } from "@/lib/utils/format";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export default async function CompanySettings() {
  const ctx = await requireOrg();
  const supabase = await createClient();
  const [{ data: org }, { data: st }, { data: seg }] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", ctx.org.id).single(),
    supabase.from("organization_settings").select("*").eq("organization_id", ctx.org.id).single(),
    ctx.org.segment_id ? supabase.from("segments").select("name").eq("id", ctx.org.segment_id).single() : Promise.resolve({ data: null }),
  ]);
  const readOnly = !ctx.permissions.has("settings.manage");
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "nexora.app";
  return (
    <form action={updateOrganization} className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <fieldset disabled={readOnly} className="space-y-4">
        <Card>
          <CardHeader title="Dados da empresa" description="Usados em documentos, cobranças e relatórios." />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome" htmlFor="name" required><Input id="name" name="name" defaultValue={org?.name} required /></Field>
            <Field label="Razão social" htmlFor="legal_name"><Input id="legal_name" name="legal_name" defaultValue={org?.legal_name ?? ""} /></Field>
            <Field label="CNPJ/CPF" htmlFor="document" hint={org?.document ? formatDocument(org.document) : undefined}><Input id="document" name="document" defaultValue={org?.document ?? ""} inputMode="numeric" /></Field>
            <Field label="E-mail financeiro" htmlFor="email"><Input id="email" name="email" type="email" defaultValue={org?.email ?? ""} /></Field>
            <Field label="Telefone" htmlFor="phone"><Input id="phone" name="phone" defaultValue={org?.phone ?? ""} /></Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Preferências" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Fuso horário" htmlFor="tz">
              <Select id="tz" name="timezone" defaultValue={st?.timezone}>
                {["America/Sao_Paulo", "America/Manaus", "America/Belem", "America/Fortaleza", "America/Recife", "America/Cuiaba", "America/Porto_Velho", "America/Rio_Branco", "America/Noronha"].map((t) => <option key={t} value={t}>{t.replace("America/", "").replace("_", " ")}</option>)}
              </Select>
            </Field>
            <Field label="Início do ano fiscal" htmlFor="fy">
              <Select id="fy" name="fiscal_year_start_month" defaultValue={String(st?.fiscal_year_start_month ?? 1)}>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </Select>
            </Field>
            <Field label="Retenção de dados (dias)" htmlFor="ret" hint="Política de retenção (LGPD). Mínimo 180, padrão 5 anos.">
              <Input id="ret" name="data_retention_days" type="number" min={180} max={3650} defaultValue={st?.data_retention_days} />
            </Field>
            <div className="space-y-2 self-end">
              <label className="flex items-center gap-2.5 text-[13px]"><Checkbox name="ai_enabled" defaultChecked={st?.ai_enabled} /> Permitir NEXORA AI para a equipe</label>
              <label className="flex items-center gap-2.5 text-[13px]"><Checkbox name="low_stock_alerts" defaultChecked={st?.low_stock_alerts} /> Alertas de estoque baixo</label>
            </div>
          </CardBody>
        </Card>
        {!readOnly && <div className="flex justify-end"><Button type="submit">Salvar alterações</Button></div>}
      </fieldset>
      <Card className="h-fit">
        <CardBody className="space-y-4 pt-5 text-[13px]">
          <div><p className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">Endereço de acesso</p><p className="mt-1 font-mono text-[12.5px]">{ctx.org.slug}.{root}</p></div>
          <div><p className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">Segmento</p><p className="mt-1">{seg?.name ?? "—"}</p></div>
          <div><p className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">Plano</p><p className="mt-1">{ctx.subscription?.plan.name ?? "Sem plano"}</p></div>
          <p className="border-t border-border pt-4 text-[12px] leading-relaxed text-muted">Seus dados ficam isolados dos de outras empresas por políticas de segurança no banco de dados. Toda alteração é registrada na auditoria.</p>
        </CardBody>
      </Card>
    </form>
  );
}
