import { requireOrg } from "@/lib/auth/context";
import { PageHeader } from "@/components/app/page-header";
import { SettingsTabs } from "./tabs";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireOrg();
  const p = ctx.permissions;
  const items = [
    { key: "empresa", href: "/app/configuracoes", label: "Empresa", show: true },
    { key: "modulos", href: "/app/configuracoes/modulos", label: "Módulos", show: true },
    { key: "usuarios", href: "/app/configuracoes/usuarios", label: "Usuários e permissões", show: p.has("members.manage") },
    { key: "assinatura", href: "/app/configuracoes/assinatura", label: "Plano e cobrança", show: p.has("billing.read") },
    { key: "indicacoes", href: "/app/configuracoes/indicacoes", label: "Indique e ganhe", show: p.has("billing.read") },
    { key: "auditoria", href: "/app/configuracoes/auditoria", label: "Auditoria", show: p.has("audit.read") },
    { key: "perfil", href: "/app/configuracoes/perfil", label: "Meu perfil", show: true },
    { key: "privacidade", href: "/app/configuracoes/privacidade", label: "Privacidade e dados", show: true },
  ].filter((i) => i.show);
  return (
    <div>
      <PageHeader title="Configurações" description={`Ambiente de ${ctx.org.name}`} />
      <SettingsTabs items={items} />
      <div className="mt-6">{children}</div>
    </div>
  );
}
