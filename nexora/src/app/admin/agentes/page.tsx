import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";
import { History } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Sede3D, type AgentRow } from "./sede-3d";

export const metadata = { title: "Agentes" };
export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  await requireSuperadmin();
  const db = createAdminClient();
  const [{ data: status }, { data: log }] = await Promise.all([
    db.from("agent_status").select("id, name, estado, tarefa, ultimo, atualizado_em"),
    db.from("agent_log").select("agent_id, texto, created_at").in("tipo", ["fim", "commit", "nota", "banco", "publicou"]).order("created_at", { ascending: false }).limit(60),
  ]);
  return (
    <>
      <PageHeader title="Sede dos agentes" description="A empresa de agentes da NEXORA em 3D: quem está trabalhando, em quê, e o último trabalho de cada um. Atualiza sozinha a cada 30 segundos." actions={<Button asChild variant="outline"><Link href="/admin/agentes/historico"><History /> Histórico completo</Link></Button>} />
      <Sede3D status={(status ?? []) as AgentRow[]} log={log ?? []} />
    </>
  );
}
