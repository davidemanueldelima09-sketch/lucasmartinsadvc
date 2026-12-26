import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { date } from "@/lib/utils/format";
import { AdminFilter, clean } from "../ui";
import { loadNexoraUserIds } from "@/lib/admin/nexora-users.server";

export const metadata = { title: "Usuários" };

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireSuperadmin();
  const { q } = await searchParams;
  let query = createAdminClient().from("profiles").select("id, full_name, email, is_superadmin, created_at").order("created_at", { ascending: false }).limit(200);
  const term = clean(q);
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
  const [{ data: all }, nexora] = await Promise.all([query, loadNexoraUserIds(createAdminClient())]);
  // O Supabase é compartilhado com outro app: mostra só contas do NEXORA
  const data = (all ?? []).filter((u) => nexora.has(u.id));
  const hidden = (all ?? []).length - data.length;
  const ids = data.map((u) => u.id);
  const { data: mem } = ids.length
    ? await createAdminClient().from("organization_members").select("user_id, organizations(name)").in("user_id", ids)
    : { data: [] };
  const orgsOf = (id: string) => (mem ?? []).filter((m) => m.user_id === id).map((m) => m.organizations?.name).filter(Boolean).join(", ");
  return (
    <>
      <PageHeader title="Usuários" description={`Contas cadastradas na plataforma. Superadmins são definidos por NEXORA_SUPERADMIN_EMAILS.${hidden ? ` ${hidden} conta(s) de outro app no mesmo banco não aparecem.` : ""}`} />
      <Card>
        <AdminFilter q={q} base="/admin/usuarios" />
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Usuário</TH><TH>Empresas</TH><TH>Cadastro</TH><TH /></TR></THead>
          <TBody>
            {data.map((u) => (
              <TR key={u.id}>
                <TD><span className="text-[13.5px] font-medium">{u.full_name || "—"}</span><span className="block text-[12px] text-muted">{u.email}</span></TD>
                <TD className="text-[13px]">{orgsOf(u.id) || "—"}</TD>
                <TD className="tabular text-[13px] text-muted">{date(u.created_at)}</TD>
                <TD className="text-right">{u.is_superadmin && <Badge tone="yellow">Superadmin</Badge>}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
