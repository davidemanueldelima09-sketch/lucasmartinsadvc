import { NextResponse } from "next/server";
import { getOrgContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { exportSchema } from "@/components/reports/params";
import { exportTable } from "@/components/reports/data";
import { buildPdf, buildXlsx } from "@/components/reports/export";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ type: string }> }) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!ctx.permissions.has("reports.read") || !ctx.modules.has("reports")) {
    return NextResponse.json({ error: "Sem permissão para exportar relatórios." }, { status: 403 });
  }
  const url = new URL(request.url);
  const parsed = exportSchema.safeParse({
    type: (await params).type,
    format: url.searchParams.get("format") ?? "xlsx",
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  if (!(await rateLimit(`export:${ctx.user.id}`, 30, 300, true))) {
    return NextResponse.json({ error: "Muitas exportações seguidas. Aguarde alguns minutos." }, { status: 429 });
  }

  const { type, format, from, to } = parsed.data;
  const supabase = await createClient();
  const table = await exportTable(supabase as never, ctx.org.id, type, { from, to });
  const meta = { orgName: ctx.org.name, from, to };
  const file = format === "xlsx" ? await buildXlsx(table, meta) : buildPdf(table, meta);

  await createAdminClient().from("audit_logs").insert({
    organization_id: ctx.org.id, actor_id: ctx.user.id, action: "export", entity: "reports",
    summary: `Exportação ${type} (${format.toUpperCase()}) ${from} a ${to} · ${table.rows.length} linhas`,
  });

  const name = `nexora-${type}-${from}-a-${to}.${format}`;
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": format === "xlsx" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
