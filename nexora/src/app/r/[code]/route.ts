import { NextResponse, type NextRequest } from "next/server";
import { REF_COOKIE, parseRefCode, refCookieOptions } from "@/lib/referral";

/** Link de indicação: guarda o código (30 dias) e leva ao cadastro. Não dá nenhum benefício sozinho. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = parseRefCode((await params).code);
  const target = request.nextUrl.clone();
  target.pathname = "/cadastro";
  target.search = code ? "?indicacao=1" : "";
  const res = NextResponse.redirect(target);
  if (code) res.cookies.set(REF_COOKIE, code, refCookieOptions);
  return res;
}
