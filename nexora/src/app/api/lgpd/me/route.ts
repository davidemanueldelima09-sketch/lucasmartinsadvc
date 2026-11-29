import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";

/** LGPD art. 18 — portabilidade: dados pessoais do titular em JSON. */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  if (!(await rateLimit(`lgpd-me:${user.id}`, 5, 3600))) return NextResponse.json({ error: "Limite de exportações atingido. Tente em uma hora." }, { status: 429 });

  const supabase = await createClient();
  const [{ data: profile }, { data: memberships }, { data: conversations }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, phone, avatar_url, created_at, updated_at").eq("id", user.id).single(),
    supabase.from("organization_members").select("role, status, created_at, organizations(name, slug)").eq("user_id", user.id),
    supabase.from("ai_conversations").select("id, organization_id, title, created_at, ai_messages(role, content, created_at)").eq("user_id", user.id),
  ]);
  // Ações do próprio titular na auditoria (a RLS de auditoria exige audit.read; o filtro por actor_id garante que é só dele).
  const admin = createAdminClient();
  const { data: audit } = await admin
    .from("audit_logs")
    .select("action, entity, entity_id, summary, created_at, organization_id")
    .eq("actor_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5000);
  await admin.from("audit_logs").insert({ actor_id: user.id, action: "export", entity: "lgpd", summary: "Exportação dos dados pessoais (titular)" });

  const body = {
    gerado_em: new Date().toISOString(),
    titular: { id: user.id, email: user.email, criado_em: user.created_at },
    perfil: profile,
    empresas: memberships ?? [],
    conversas_ia: conversations ?? [],
    acoes_registradas: audit ?? [],
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="meus-dados-nexora-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
