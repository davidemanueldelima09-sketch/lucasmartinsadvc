/** Origem de uma URL (ou null se inválida). */
function origin(value: string | undefined) {
  try {
    return value ? new URL(value).origin : null;
  } catch {
    return null;
  }
}

/**
 * Content-Security-Policy com nonce por requisição (Next aplica o nonce aos
 * próprios scripts ao ler este header). Ver docs/01-app/02-guides/content-security-policy.
 */
export function buildCsp(nonce: string, isDev = process.env.NODE_ENV !== "production") {
  const supabase = origin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const sentry = origin(process.env.NEXT_PUBLIC_SENTRY_DSN);
  const connect = ["'self'", supabase, supabase?.replace(/^http/, "ws"), sentry].filter(Boolean).join(" ");
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connect}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    // checkout hospedado do Asaas (redirecionamento após envio de formulário)
    "form-action 'self' https://sandbox.asaas.com https://www.asaas.com https://asaas.com",
    "object-src 'none'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
  ];
  if (!isDev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}
