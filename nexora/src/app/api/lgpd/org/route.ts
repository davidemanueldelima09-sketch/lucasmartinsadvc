import { NextResponse } from "next/server";
import { getOrgContext, getUser } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { exportFilename, MAX_ROWS_PER_TABLE, ORG_EXPORT_TABLES, readAllRows } from "@/lib/lgpd/export";

export const maxDuration = 60;

/** Exportação completa dos dados da empresa ativa (somente proprietário). */
export async function GET() {
  if (!(await getUser())) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Sem empresa ativa" }, { status: 404 });
  if (ctx.role !== "owner") return NextResponse.json({ error: "Apenas o proprietário pode exportar todos os dados" }, { status: 403 });
  if (!(await rateLimit(`lgpd-org:${ctx.org.id}`, 3, 3600))) return NextResponse.json({ error: "Limite de exportações atingido. Tente em uma hora." }, { status: 429 });

  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("*").eq("id", ctx.org.id).single();
  const tables: Record<string, unknown[]> = {};
  const notes: Record<string, string> = {};
  for (const t of ORG_EXPORT_TABLES) {
    const res = await readAllRows(supabase, t.table, ctx.org.id, t.columns);
    tables[t.table] = res.rows;
    if (res.truncated) notes[t.table] = `Limitado a ${MAX_ROWS_PER_TABLE} linhas; solicite ao suporte a exportação completa.`;
    if (res.error) notes[t.table] = "Não foi possível ler esta tabela.";
  }
  await createAdminClient().from("audit_logs").insert({
    organization_id: ctx.org.id, actor_id: ctx.user.id, action: "export", entity: "lgpd",
    summary: "Exportação completa dos dados da empresa (LGPD)",
  });

  const body = { gerado_em: new Date().toISOString(), empresa: org, observacoes: notes, tabelas: tables };
  return new NextResponse(JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFilename("nexora-empresa", ctx.org.slug)}"`,
      "Cache-Control": "no-store",
    },
  });
}
