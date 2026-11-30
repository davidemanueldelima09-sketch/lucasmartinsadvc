import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MapPin, Pencil, Phone } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { addInteraction } from "@/lib/actions/business";
import { STATUS } from "@/lib/resources/registry";
import { vocabFor } from "@/lib/niches";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Kpi } from "@/components/app/kpi";
import { WhatsappButton } from "@/components/business/whatsapp-link";
import { date, dateTime, docNumber, formatDocument, money } from "@/lib/utils/format";
import { todayISO } from "@/lib/utils/dates";

const KIND: Record<string, string> = { note: "Nota", call: "Ligação", email: "E-mail", meeting: "Reunião", whatsapp: "WhatsApp", visit: "Visita" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireModule("crm", "crm.read");
  const v = vocabFor(ctx.org.niche);
  const supabase = await createClient();
  const { data: c } = await supabase.from("customers").select("*").eq("id", id).eq("organization_id", ctx.org.id).maybeSingle();
  if (!c) notFound();
  const today = todayISO();
  const [{ data: interactions }, { data: orders }, { data: entries }] = await Promise.all([
    supabase.from("interactions").select("id, kind, subject, body, occurred_at").eq("customer_id", id).eq("organization_id", ctx.org.id).order("occurred_at", { ascending: false }).limit(30),
    ctx.permissions.has("sales.read") ? supabase.from("orders").select("id, number, status, total, issued_on").eq("customer_id", id).eq("organization_id", ctx.org.id).order("issued_on", { ascending: false }).limit(10) : Promise.resolve({ data: null }),
    ctx.permissions.has("finance.read") ? supabase.from("financial_entries").select("amount, status, due_on").eq("customer_id", id).eq("organization_id", ctx.org.id).eq("type", "income").neq("status", "canceled") : Promise.resolve({ data: null }),
  ]);
  const confirmed = (orders ?? []).filter((o) => ["confirmed", "fulfilled"].includes(o.status));
  const lifetime = confirmed.reduce((a, o) => a + Number(o.total), 0);
  const open = (entries ?? []).filter((e) => e.status === "pending").reduce((a, e) => a + Number(e.amount), 0);
  const overdue = (entries ?? []).filter((e) => e.status === "pending" && e.due_on < today).reduce((a, e) => a + Number(e.amount), 0);
  const [statusLabel, tone] = STATUS.customer[c.status];

  return (
    <div>
      <PageHeader
        title={<span className="flex items-center gap-3">{c.name}<Badge tone={tone} dot>{statusLabel}</Badge></span>}
        description={[c.trade_name, formatDocument(c.document)].filter((v) => v && v !== "—").join(" · ") || undefined}
        breadcrumbs={[{ label: v.customers, href: "/app/crm/clientes" }, { label: c.name }]}
        actions={
          <>
            <WhatsappButton phone={c.phone} message={`Olá, ${c.name.split(" ")[0]}! Aqui é da ${ctx.org.name}.`} />
            {ctx.permissions.has("crm.write") && (
          <>
            {ctx.permissions.has("sales.write") && ctx.modules.has("sales") && <Button asChild variant="outline" size="sm"><Link href="/app/vendas/orcamentos/novo">Novo orçamento</Link></Button>}
            <Button asChild variant="outline" size="sm"><Link href={`/app/crm/clientes/${id}/editar`}><Pencil /> Editar</Link></Button>
          </>
            )}
          </>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Kpi label="Total comprado" value={money(lifetime)} hint={`${confirmed.length} pedido${confirmed.length === 1 ? "" : "s"}`} />
        <Kpi label="Em aberto" value={money(open)} hint="a receber" />
        <Kpi label="Vencido" value={money(overdue)} tone={overdue > 0 ? "danger" : undefined} hint={overdue > 0 ? `cobrar ${v.customer.toLowerCase()}` : "em dia"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Histórico de relacionamento" description="Ligações, reuniões, mensagens e anotações" />
            {ctx.permissions.has("crm.write") && (
              <form action={addInteraction} className="grid gap-2 border-y border-border bg-surface-2/50 p-4 sm:grid-cols-[150px_1fr]">
                <input type="hidden" name="customer_id" value={id} />
                <Select name="kind" defaultValue="note" aria-label="Tipo">
                  {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
                <Input name="subject" placeholder="Assunto — ex.: Retorno sobre proposta" required aria-label="Assunto" />
                <Textarea name="body" placeholder="Detalhes (opcional)" className="min-h-16 sm:col-span-2" aria-label="Detalhes" />
                <div className="flex justify-end sm:col-span-2"><Button type="submit" size="sm" variant="inverse">Registrar</Button></div>
              </form>
            )}
            {interactions?.length ? (
              <ol className="relative space-y-5 px-5 py-5 before:absolute before:bottom-5 before:left-[27px] before:top-6 before:w-px before:bg-border">
                {interactions.map((i) => (
                  <li key={i.id} className="relative pl-7">
                    <span className="absolute left-0 top-1 size-[9px] rounded-full border-2 border-surface bg-primary ring-1 ring-primary/30" />
                    <p className="text-[13px]"><span className="font-medium">{i.subject}</span> <span className="text-muted">· {KIND[i.kind]}</span></p>
                    {i.body && <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-muted">{i.body}</p>}
                    <p className="mt-1 text-[11.5px] text-subtle">{dateTime(i.occurred_at)}</p>
                  </li>
                ))}
              </ol>
            ) : <EmptyState title="Nenhuma interação registrada" description={`Registre a primeira conversa com este ${v.customer.toLowerCase()}.`} className="py-10" />}
          </Card>
          {orders && (
            <Card>
              <CardHeader title="Pedidos" />
              {orders.length ? (
                <ul className="divide-y divide-border border-t border-border">
                  {orders.map((o) => (
                    <li key={o.id}>
                      <Link href={`/app/vendas/pedidos/${o.id}`} className="flex items-center gap-3 px-5 py-2.5 text-[13px] hover:bg-surface-2/60">
                        <span className="font-mono">{docNumber("PED", o.number)}</span>
                        <span className="text-muted">{date(o.issued_on)}</span>
                        <Badge tone={STATUS.order[o.status][1]} className="ml-auto">{STATUS.order[o.status][0]}</Badge>
                        <span className="w-24 text-right font-medium tabular">{money(o.total)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="Sem pedidos" className="py-8" />}
            </Card>
          )}
        </div>
        <Card className="h-fit">
          <CardBody className="space-y-3 pt-5 text-[13px]">
            {c.email && <p className="flex items-center gap-2"><Mail className="size-4 text-subtle" /><a href={`mailto:${c.email}`} className="hover:underline">{c.email}</a></p>}
            {c.phone && <p className="flex items-center gap-2"><Phone className="size-4 text-subtle" />{c.phone}</p>}
            {(c.city || c.state) && <p className="flex items-center gap-2"><MapPin className="size-4 text-subtle" />{[c.city, c.state].filter(Boolean).join(" / ")}</p>}
            {c.source && <p className="text-muted">Origem: <span className="text-foreground">{c.source}</span></p>}
            <p className="text-muted">{v.customer} desde {date(c.created_at)}</p>
            {c.notes && <p className="whitespace-pre-line border-t border-border pt-3 text-muted">{c.notes}</p>}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
