import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { reprocessWebhook } from "@/lib/actions/admin";
import { dateTime } from "@/lib/utils/format";
import { AdminFilter, StatusBadge } from "../ui";

export const metadata = { title: "Webhooks Asaas" };
const MAP = { received: ["Recebido", "neutral"], processing: ["Processando", "purple"], processed: ["Processado", "green"], ignored: ["Ignorado", "neutral"], failed: ["Falhou", "red"] } as const;

export default async function Webhooks({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireSuperadmin();
  const { status } = await searchParams;
  let q = createAdminClient().from("asaas_webhook_events").select("id, event_id, event_type, payment_id, status, attempts, error, received_at, processed_at").order("received_at", { ascending: false }).limit(200);
  if (status && status in MAP) q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <PageHeader title="Webhooks Asaas" description="Eventos persistidos antes do processamento. Duplicados são descartados pelo id oficial do evento." />
      <Card>
        <AdminFilter search={false} status={status} base="/admin/webhooks" options={Object.entries(MAP).map(([value, [label]]) => ({ value, label }))} />
        {data?.length ? (
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Recebido</TH><TH>Evento</TH><TH>Cobrança</TH><TH>Status</TH><TH className="text-right">Tentativas</TH><TH>Erro</TH><TH /></TR></THead>
            <TBody>
              {data.map((e) => (
                <TR key={e.id}>
                  <TD className="tabular text-[13px] text-muted">{dateTime(e.received_at)}</TD>
                  <TD><span className="font-mono text-[12px]">{e.event_type}</span><span className="block font-mono text-[11px] text-subtle">{e.event_id}</span></TD>
                  <TD className="font-mono text-[11.5px] text-muted">{e.payment_id ?? "—"}</TD>
                  <TD><StatusBadge map={MAP as never} value={e.status} /></TD>
                  <TD className="text-right tabular text-[13px]">{e.attempts}</TD>
                  <TD className="max-w-xs truncate text-[12px] text-danger" title={e.error ?? ""}>{e.error ?? ""}</TD>
                  <TD className="text-right">
                    {(e.status === "failed" || e.status === "received") && (
                      <form action={reprocessWebhook}><input type="hidden" name="id" value={e.id} /><Button size="sm" variant="outline" type="submit">Reprocessar</Button></form>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : <EmptyState title="Nenhum evento recebido" description="Configure o webhook no painel do Asaas apontando para /api/webhooks/asaas." />}
      </Card>
    </>
  );
}
