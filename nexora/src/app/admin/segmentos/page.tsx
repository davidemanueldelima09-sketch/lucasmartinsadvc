import { requireSuperadmin } from "@/lib/auth/superadmin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata = { title: "Segmentos e módulos" };
const PLAN = ["", "Start", "Pro", "Business"];

export default async function Segments() {
  await requireSuperadmin();
  const db = createAdminClient();
  const [{ data: segs }, { data: mods }, { data: recs }, { data: orgs }] = await Promise.all([
    db.from("segments").select("id, code, name, is_active").order("sort_order"),
    db.from("modules").select("id, key, name, category, min_plan_rank, is_core").order("sort_order"),
    db.from("segment_module_recommendations").select("segment_id, module_id, level"),
    db.from("organizations").select("segment_id"),
  ]);
  const usage = new Map<string, number>();
  (orgs ?? []).forEach((o) => o.segment_id && usage.set(o.segment_id, (usage.get(o.segment_id) ?? 0) + 1));
  return (
    <div className="space-y-4">
      <PageHeader title="Segmentos e módulos" description="Recomendações automáticas usadas no onboarding (essencial · recomendado · opcional)." />
      <Card>
        <CardHeader title="Recomendações por segmento" />
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Segmento</TH><TH className="text-right">Empresas</TH><TH>Essenciais</TH><TH>Recomendados</TH><TH>Opcionais</TH></TR></THead>
          <TBody>
            {(segs ?? []).map((s) => {
              const byLevel = (l: string) => (recs ?? []).filter((r) => r.segment_id === s.id && r.level === l).map((r) => mods?.find((m) => m.id === r.module_id)?.name).filter(Boolean);
              return (
                <TR key={s.id}>
                  <TD className="text-[13.5px] font-medium">{s.name}</TD>
                  <TD className="text-right tabular text-[13px]">{usage.get(s.id) ?? 0}</TD>
                  <TD><div className="flex flex-wrap gap-1">{byLevel("essential").map((n) => <Badge key={n} tone="pink">{n}</Badge>)}</div></TD>
                  <TD><div className="flex flex-wrap gap-1">{byLevel("recommended").map((n) => <Badge key={n} tone="purple">{n}</Badge>)}</div></TD>
                  <TD><div className="flex flex-wrap gap-1">{byLevel("optional").map((n) => <Badge key={n}>{n}</Badge>)}</div></TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </Card>
      <Card>
        <CardHeader title="Catálogo de módulos" />
        <Table>
          <THead><TR className="hover:bg-transparent"><TH>Módulo</TH><TH>Chave</TH><TH>Categoria</TH><TH>Plano mínimo</TH></TR></THead>
          <TBody>
            {(mods ?? []).map((m) => (
              <TR key={m.id}>
                <TD className="text-[13.5px] font-medium">{m.name} {m.is_core && <Badge tone="dark" className="ml-1">Núcleo</Badge>}</TD>
                <TD className="font-mono text-[12px] text-muted">{m.key}</TD>
                <TD className="text-[13px]">{m.category}</TD>
                <TD className="text-[13px]">{PLAN[m.min_plan_rank] ?? m.min_plan_rank}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
