import { Download, ShieldCheck, Trash2, UserX } from "lucide-react";
import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { deleteMyAccount, deleteOrganization } from "@/lib/actions/lgpd";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

export const metadata = { title: "Privacidade e dados" };

export default async function PrivacyPage() {
  const ctx = await requireOrg();
  const isOwner = ctx.role === "owner";
  const { data: settings } = await (await createClient())
    .from("organization_settings")
    .select("data_retention_days")
    .eq("organization_id", ctx.org.id)
    .single();
  const years = settings ? Math.round((settings.data_retention_days / 365) * 10) / 10 : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Card>
          <CardHeader title="Meus dados pessoais" description="Baixe uma cópia dos dados ligados à sua conta: perfil, empresas das quais participa, conversas com o NEXORA AI e ações registradas." />
          <CardBody>
            <Button asChild variant="outline"><a href="/api/lgpd/me" download><Download /> Baixar meus dados (JSON)</a></Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={`Dados da empresa ${ctx.org.name}`} description="Exportação completa de cadastros, vendas, financeiro, estoque, assinatura e auditoria em um único arquivo JSON." />
          <CardBody>
            {isOwner ? (
              <Button asChild variant="outline"><a href="/api/lgpd/org" download><Download /> Exportar todos os dados da empresa</a></Button>
            ) : (
              <p className="text-[13px] text-muted">Somente o proprietário da empresa pode exportar todos os dados.</p>
            )}
            <p className="mt-3 text-[12px] text-subtle">Para relatórios do dia a dia em Excel ou PDF, use Relatórios.</p>
          </CardBody>
        </Card>

        {isOwner && (
          <Card className="border-danger/30">
            <CardHeader title="Excluir a empresa definitivamente" description="Apaga todos os dados da empresa para todos os usuários. Não é possível desfazer. Exporte os dados antes." />
            <CardBody>
              <form action={deleteOrganization} className="space-y-3">
                <Field label={`Digite o endereço da empresa (${ctx.org.slug}) para confirmar`} htmlFor="confirm">
                  <Input id="confirm" name="confirm" autoComplete="off" required placeholder={ctx.org.slug} />
                </Field>
                <p className="text-[12px] text-muted">Se houver plano pago ativo, cancele-o antes em Plano e cobrança.</p>
                <Button type="submit" variant="danger"><Trash2 /> Excluir empresa e todos os dados</Button>
              </form>
            </CardBody>
          </Card>
        )}

        <Card className="border-danger/30">
          <CardHeader title="Excluir minha conta" description="Remove seu usuário e seus dados pessoais. Registros que você criou nas empresas permanecem, sem identificação." />
          <CardBody>
            <form action={deleteMyAccount} className="space-y-3">
              <Field label="Digite seu e-mail para confirmar" htmlFor="confirm_email">
                <Input id="confirm_email" name="confirm_email" type="email" autoComplete="off" required placeholder={ctx.user.email} />
              </Field>
              <p className="text-[12px] text-muted">Se você for o único proprietário de uma empresa, transfira a propriedade ou exclua a empresa antes.</p>
              <Button type="submit" variant="danger"><UserX /> Excluir minha conta</Button>
            </form>
          </CardBody>
        </Card>
      </div>

      <Card className="h-fit">
        <CardBody className="space-y-3 pt-5 text-[13px] leading-relaxed text-muted">
          <p className="flex items-center gap-2 font-medium text-foreground"><ShieldCheck className="size-4 text-success" /> Seus direitos (LGPD)</p>
          <p>Você pode acessar, corrigir, exportar e excluir seus dados a qualquer momento. Correções de perfil ficam em Meu perfil.</p>
          {years !== null && <p>Retenção configurada para esta empresa: <strong className="text-foreground">{settings!.data_retention_days} dias</strong> (≈ {years} anos). Altere em Empresa.</p>}
          <p>Toda exportação e exclusão fica registrada na auditoria.</p>
        </CardBody>
      </Card>
    </div>
  );
}
