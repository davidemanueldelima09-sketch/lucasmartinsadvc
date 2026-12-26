import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { changePassword, updateProfile } from "@/lib/actions/settings";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { MfaCard } from "@/components/app/mfa-card";

export const metadata = { title: "Meu perfil" };

export default async function ProfilePage() {
  const ctx = await requireOrg();
  const { data: p } = await (await createClient()).from("profiles").select("full_name, phone, email, is_superadmin").eq("id", ctx.user.id).single();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Dados pessoais" />
        <CardBody>
          <form action={updateProfile} className="space-y-4">
            <Field label="Nome completo" htmlFor="full_name"><Input id="full_name" name="full_name" defaultValue={p?.full_name} required /></Field>
            <Field label="E-mail" htmlFor="em" hint="Para alterar o e-mail, contate o suporte."><Input id="em" value={p?.email ?? ""} disabled /></Field>
            <Field label="Telefone" htmlFor="phone"><Input id="phone" name="phone" defaultValue={p?.phone ?? ""} /></Field>
            <div className="flex justify-end"><Button type="submit">Salvar</Button></div>
          </form>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Senha" description="Use ao menos 10 caracteres com letras e números." />
        <CardBody>
          <form action={changePassword} className="space-y-4">
            <Field label="Nova senha" htmlFor="password"><Input id="password" name="password" type="password" autoComplete="new-password" required /></Field>
            <Field label="Confirmar nova senha" htmlFor="confirm"><Input id="confirm" name="confirm" type="password" autoComplete="new-password" required /></Field>
            <div className="flex justify-end"><Button type="submit" variant="inverse">Alterar senha</Button></div>
          </form>
        </CardBody>
      </Card>
      <div className="lg:col-span-2"><MfaCard required={!!p?.is_superadmin} /></div>
    </div>
  );
}
