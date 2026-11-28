import { redirect } from "next/navigation";
import { UserPlus } from "lucide-react";
import { requireOrg } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { changeMemberRole, inviteMember, removeMember, resendInvitation, revokeInvitation } from "@/lib/actions/settings";
import { ROLE_LABEL, ROLES, type Role } from "@/lib/auth/permissions";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ConfirmButton } from "@/components/resource/delete-button";
import { CopyButton } from "@/components/app/copy-button";
import { date, initials } from "@/lib/utils/format";

export const metadata = { title: "Usuários e permissões" };

const AREAS: [string, string][] = [["crm", "CRM"], ["catalog", "Catálogo"], ["sales", "Vendas"], ["finance", "Financeiro"], ["inventory", "Estoque"], ["purchasing", "Compras"], ["production", "Produção"], ["services", "Serviços"], ["people", "Pessoas"], ["tasks", "Tarefas"], ["marketing", "Marketing"]];

export default async function UsersSettings({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const ctx = await requireOrg();
  if (!ctx.permissions.has("members.manage")) redirect("/app/configuracoes?erro=permissao");
  const supabase = await createClient();
  const [{ data: members }, { data: invites }, { data: rp }] = await Promise.all([
    supabase.from("organization_members").select("user_id, role, status, created_at").eq("organization_id", ctx.org.id).order("created_at"),
    supabase.from("invitations").select("id, email, role, token, expires_at, created_at").eq("organization_id", ctx.org.id).is("accepted_at", null).is("revoked_at", null).order("created_at", { ascending: false }),
    supabase.from("role_permissions").select("role, permission_key"),
  ]);
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const prof = new Map((profiles ?? []).map((p) => [p.id, p]));
  const has = (role: string, key: string) => (rp ?? []).some((r) => r.role === role && r.permission_key === key);
  const isOwner = ctx.role === "owner";
  const app = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const used = (members ?? []).length + (invites ?? []).length;

  return (
    <div className="space-y-5">
      {aviso === "convite-enviado" && (
        <p role="status" className="rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-[13px] text-success">Convite enviado por e-mail. Ele também aparece abaixo, com o link para copiar.</p>
      )}
      {aviso === "convite-link" && (
        <p role="status" className="rounded-lg border border-[#ffe500]/50 bg-warning-soft px-4 py-3 text-[13px] text-warning-ink">Convite criado, mas o e-mail não foi enviado (envio de e-mails não configurado ou indisponível). Use <strong>Copiar link</strong> abaixo e mande para a pessoa.</p>
      )}
      <Card>
        <CardHeader title="Membros" description={`${used} de ${ctx.subscription?.plan.max_users ?? "—"} usuários do plano (incluindo convites pendentes)`} />
        <form action={inviteMember} className="grid gap-2 border-y border-border bg-surface-2/50 p-3 sm:grid-cols-[1fr_180px_auto]">
          <Input name="email" type="email" placeholder="email@empresa.com.br" required aria-label="E-mail do convidado" />
          <Select name="role" defaultValue="member" aria-label="Papel">
            {ROLES.filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </Select>
          <Button type="submit" variant="inverse"><UserPlus /> Convidar</Button>
        </form>
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Usuário</TH><TH>Papel</TH><TH>Desde</TH><TH className="w-px"><span className="sr-only">Ações</span></TH></TR></THead>
          <TBody>
            {(members ?? []).map((m) => {
              const p = prof.get(m.user_id);
              const self = m.user_id === ctx.user.id;
              const locked = self || (m.role === "owner" && !isOwner);
              return (
                <TR key={m.user_id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <span className="grid size-8 place-items-center rounded-full bg-surface-3 text-[11px] font-semibold">{initials(p?.full_name || p?.email)}</span>
                      <div><p className="text-[13.5px] font-medium">{p?.full_name || "—"} {self && <span className="text-muted">(você)</span>}</p><p className="text-[12px] text-muted">{p?.email}</p></div>
                    </div>
                  </TD>
                  <TD>
                    {locked ? <Badge tone={m.role === "owner" ? "dark" : "neutral"}>{ROLE_LABEL[m.role as Role]}</Badge> : (
                      <form action={changeMemberRole} className="flex items-center gap-2">
                        <input type="hidden" name="user" value={m.user_id} />
                        <Select name="role" defaultValue={m.role} className="h-8 w-40 text-[13px]" aria-label="Papel">
                          {ROLES.filter((r) => r !== "owner" || isOwner).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                        </Select>
                        <Button type="submit" size="sm" variant="ghost">Salvar</Button>
                      </form>
                    )}
                  </TD>
                  <TD className="text-[13px] text-muted">{date(m.created_at)}</TD>
                  <TD>{!locked && <ConfirmButton action={removeMember} hidden={{ user: m.user_id }} label="Remover" title="Remover usuário?" description="A pessoa perde o acesso imediatamente. Os registros criados por ela são mantidos." confirmLabel="Remover acesso" triggerVariant="ghost" />}</TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </Card>

      {(invites ?? []).length > 0 && (
        <Card>
          <CardHeader title="Convites pendentes" description="Enviado por e-mail quando o envio está configurado; você também pode copiar o link. Expira em 7 dias e só funciona com o e-mail convidado." />
          <ul className="divide-y divide-border border-t border-border">
            {(invites ?? []).map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[13px]">
                <span className="font-medium">{i.email}</span>
                <Badge>{ROLE_LABEL[i.role as Role]}</Badge>
                <span className="text-muted">expira {date(i.expires_at)}</span>
                <span className="ml-auto flex gap-2">
                  <CopyButton value={`${app}/convite/${i.token}`} label="Copiar link" />
                  <form action={resendInvitation}><input type="hidden" name="id" value={i.id} /><Button type="submit" size="sm" variant="outline">Reenviar e-mail</Button></form>
                  <form action={revokeInvitation}><input type="hidden" name="id" value={i.id} /><Button type="submit" size="sm" variant="ghost">Revogar</Button></form>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader title="Matriz de permissões" description="O que cada papel pode fazer. L = ler · E = editar · X = excluir" />
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Área</TH>{ROLES.map((r) => <TH key={r} className="text-center">{ROLE_LABEL[r]}</TH>)}</TR></THead>
          <TBody>
            {AREAS.map(([k, label]) => (
              <TR key={k}>
                <TD className="font-medium">{label}</TD>
                {ROLES.map((r) => (
                  <TD key={r} className="text-center font-mono text-[12px]">
                    {["read", "write", "delete"].map((a, i) => <span key={a} className={has(r, `${k}.${a}`) ? "text-foreground" : "text-subtle/40"}>{"LEX"[i]}</span>)}
                  </TD>
                ))}
              </TR>
            ))}
            {[["reports.read", "Relatórios"], ["ai.use", "NEXORA AI"], ["settings.manage", "Configurações"], ["members.manage", "Usuários"], ["billing.manage", "Contratar plano"], ["audit.read", "Auditoria"]].map(([k, label]) => (
              <TR key={k}>
                <TD className="font-medium">{label}</TD>
                {ROLES.map((r) => <TD key={r} className="text-center">{has(r, k) ? <span className="text-success">●</span> : <span className="text-subtle/40">—</span>}</TD>)}
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
