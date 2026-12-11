import { NextResponse, type NextRequest } from "next/server";
import { REF_COOKIE, parseRefCode, refCookieOptions } from "@/lib/referral";
import { createServerClient } from "@supabase/ssr";
import { orgSlugFromHost } from "@/lib/tenant";
import { buildCsp } from "@/lib/csp";

const PROTECTED = ["/app", "/admin", "/onboarding", "/checkout", "/parceiro"];

export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  // Nunca confiar em header vindo do cliente
  requestHeaders.delete("x-nexora-org");
  requestHeaders.delete("x-nexora-path");

  const slug = orgSlugFromHost(request.headers.get("host"), process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000");
  if (slug) requestHeaders.set("x-nexora-org", slug);

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const url = request.nextUrl.clone();
  // Caminho real para o layout do painel decidir o bloqueio (sobrescreve qualquer valor do cliente)
  requestHeaders.set("x-nexora-path", slug && url.pathname === "/" ? "/app" : url.pathname);
  let response: NextResponse;
  // Subdomínio da empresa: a raiz abre o painel
  if (slug && url.pathname === "/") {
    url.pathname = "/app";
    response = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } });
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  response.headers.set("Content-Security-Policy", csp);

  // Renova a sessão (não remover: mantém o token válido)
  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  if (!data.user && PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(login);
  }

  if (data.user && PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))) {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
      const verify = request.nextUrl.clone();
      verify.pathname = "/login/verificar";
      verify.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
      return NextResponse.redirect(verify);
    }
  }

  // ?ref=código em qualquer página do site: guarda a indicação para o onboarding
  const ref = parseRefCode(request.nextUrl.searchParams.get("ref"));
  if (ref && !data.user) response.cookies.set(REF_COOKIE, ref, refCookieOptions);

  if (data.user && (path === "/login" || path === "/cadastro")) {
    const app = request.nextUrl.clone();
    app.pathname = "/app";
    app.search = "";
    return NextResponse.redirect(app);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/webhooks|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
