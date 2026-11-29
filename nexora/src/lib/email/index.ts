import "server-only";

export type SendResult = { sent: true; id: string } | { sent: false; reason: "not_configured" | "invalid" | "api_error" | "network_error" };

export type SendEmailInput = { to: string | string[]; subject: string; html: string; text: string; replyTo?: string };

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Envia e-mail transacional pela API REST da Resend.
 * Nunca lança exceção e nunca finge sucesso: o chamador decide o que mostrar.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.warn("[email] RESEND_API_KEY/EMAIL_FROM não configurados — e-mail não enviado:", input.subject);
    return { sent: false, reason: "not_configured" };
  }
  const to = (Array.isArray(input.to) ? input.to : [input.to]).map((t) => t.trim());
  if (!to.length || to.some((t) => !EMAIL_RE.test(t)) || (input.replyTo && !EMAIL_RE.test(input.replyTo))) {
    return { sent: false, reason: "invalid" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject: input.subject.slice(0, 200), html: input.html, text: input.text, ...(input.replyTo ? { reply_to: input.replyTo } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[email] Resend respondeu", res.status);
      return { sent: false, reason: "api_error" };
    }
    const data = (await res.json().catch(() => ({}))) as { id?: string };
    return { sent: true, id: data.id ?? "" };
  } catch (e) {
    console.error("[email] falha de rede:", e instanceof Error ? e.message : e);
    return { sent: false, reason: "network_error" };
  }
}
