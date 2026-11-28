import Link from "next/link";
import { Plus } from "lucide-react";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Kanban } from "@/components/business/kanban";

export const metadata = { title: "Funil comercial" };

export default async function FunnelPage() {
  const ctx = await requireModule("crm", "crm.read");
  const supabase = await createClient();
  const [{ data: stages }, { data: opps }] = await Promise.all([
    supabase.from("pipeline_stages").select("id, name, kind, probability, position").eq("organization_id", ctx.org.id).order("position"),
    supabase.from("opportunities").select("id, title, value, stage_id, expected_close_on, customers(name)").eq("organization_id", ctx.org.id).order("created_at", { ascending: false }).limit(500),
  ]);
  return (
    <div>
      <PageHeader
        title="Funil comercial"
        description="Arraste as oportunidades entre as etapas. Valor ponderado pela probabilidade de cada etapa."
        breadcrumbs={[{ label: "CRM", href: "/app/crm/clientes" }, { label: "Funil" }]}
        actions={ctx.permissions.has("crm.write") ? <Button asChild><Link href="/app/crm/oportunidades/novo"><Plus /> Nova oportunidade</Link></Button> : undefined}
      />
      <Kanban
        canWrite={ctx.permissions.has("crm.write")}
        stages={(stages ?? []).map((s) => ({ id: s.id, name: s.name, kind: s.kind, probability: s.probability }))}
        cards={(opps ?? []).map((o) => ({ id: o.id, title: o.title, value: Number(o.value), stageId: o.stage_id, customer: o.customers?.name ?? "", due: o.expected_close_on }))}
      />
    </div>
  );
}
