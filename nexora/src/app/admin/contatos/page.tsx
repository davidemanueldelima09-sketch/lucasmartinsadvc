import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { setContactStatus } from "@/lib/actions/admin";
import { dateTime } from "@/lib/utils/format";
import { StatusBadge } from "../ui";

export const metadata = { title: "Contatos" };
const MAP = { new: ["Novo", "pink"], in_progress: ["Em atendimento", "purple"], closed: ["Encerrado", "neutral"] } as const;

export default async function Contacts() {
  await requireSuperadmin();
  const { data } = await createAdminClient().from("contact_requests").select("*").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <PageHeader title="Contatos" description="Mensagens enviadas pelo formulário do site." />
      <Card>
        {data?.length ? (
          <ul className="divide-y divide-border">
            {data.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13.5px] font-semibold">{c.name}</span>
                    <span className="text-[12.5px] text-muted">{c.email}{c.company ? ` · ${c.company}` : ""}{c.phone ? ` · ${c.phone}` : ""}</span>
                    <StatusBadge map={MAP as never} value={c.status} />
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed">{c.message}</p>
                  <p className="mt-1 text-[12px] text-subtle">{dateTime(c.created_at)}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {(["in_progress", "closed"] as const).filter((s) => s !== c.status).map((s) => (
                    <form key={s} action={setContactStatus}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value={s} />
                      <Button size="sm" variant="ghost" type="submit">{s === "closed" ? "Encerrar" : "Atender"}</Button></form>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="Nenhuma mensagem recebida" />}
      </Card>
    </>
  );
}
