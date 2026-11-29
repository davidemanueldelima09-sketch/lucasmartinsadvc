import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth/context";
import { BUY_NOW_COOKIE, PLAN_INTENT_COOKIE, intentCookieOptions, parsePlanIntent } from "@/lib/plan-intent";

/**
 * "Assinar agora" no site. Só registra a preferência (cookie) e encaminha:
 * logado → tela de assinatura com o plano pré-selecionado; visitante → cadastro.
 * Nenhuma cobrança é criada aqui: o pagamento só nasce ao confirmar no checkout do painel.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const intent = parsePlanIntent(sp.get("plano") ?? "pro", sp.get("ciclo"));
  const user = await getUser();

  const target = request.nextUrl.clone();
  target.search = "";
  if (user) {
    target.pathname = "/app/configuracoes/assinatura";
  } else {
    target.pathname = "/cadastro";
    if (intent) {
      target.searchParams.set("plano", intent.plan);
      target.searchParams.set("ciclo", intent.cycle === "yearly" ? "anual" : "mensal");
    }
    target.searchParams.set("assinar", "1");
  }

  const res = NextResponse.redirect(target);
  if (intent) res.cookies.set(PLAN_INTENT_COOKIE, `${intent.plan}:${intent.cycle}`, intentCookieOptions);
  if (!user) res.cookies.set(BUY_NOW_COOKIE, "1", intentCookieOptions);
  return res;
}
