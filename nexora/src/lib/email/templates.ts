/** Templates de e-mail transacional do NEXORA (HTML em tabelas, compatível com clientes de e-mail). */

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Só aceita URLs http(s); qualquer outra coisa vira "#". */
export function safeUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? escapeHtml(u.toString()) : "#";
  } catch {
    return "#";
  }
}

export type EmailContent = { subject: string; html: string; text: string };

function layout(opts: { title: string; bodyHtml: string; cta?: { label: string; url: string }; footer?: string }) {
  const cta = opts.cta
    ? `<tr><td style="padding:8px 32px 24px"><a href="${safeUrl(opts.cta.url)}" style="display:inline-block;background:#FF168D;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px">${escapeHtml(opts.cta.label)}</a></td></tr>`
    : "";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(opts.title)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f3;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#0B0B0D">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f3;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e7e5;border-radius:12px;overflow:hidden">
<tr><td style="background:#0B0B0D;padding:20px 32px"><span style="color:#ffffff;font-weight:700;letter-spacing:3px;font-size:14px">NEXORA</span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#FF168D;margin-left:6px;vertical-align:middle"></span></td></tr>
<tr><td style="padding:28px 32px 8px"><h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;letter-spacing:-0.3px">${escapeHtml(opts.title)}</h1>${opts.bodyHtml}</td></tr>
${cta}
<tr><td style="padding:16px 32px 28px;border-top:1px solid #efefee;color:#8a8a90;font-size:12px;line-height:1.6">${opts.footer ?? "Você recebeu este e-mail porque há uma conta ou solicitação associada a este endereço no NEXORA."}</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (html: string) => `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#3a3a40">${html}</p>`;

export function invitationEmail(d: { orgName: string; inviterName: string; roleLabel: string; link: string; expiresAt: string }): EmailContent {
  const expires = new Date(d.expiresAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return {
    subject: `Convite para ${d.orgName} no NEXORA`,
    html: layout({
      title: `Você foi convidado para ${d.orgName}`,
      bodyHtml:
        p(`<strong>${escapeHtml(d.inviterName)}</strong> convidou você para acessar <strong>${escapeHtml(d.orgName)}</strong> no NEXORA como <strong>${escapeHtml(d.roleLabel)}</strong>.`) +
        p(`O convite vale até ${escapeHtml(expires)} e só funciona com este e-mail. Se ainda não tem conta, crie uma com este endereço antes de aceitar.`),
      cta: { label: "Aceitar convite", url: d.link },
      footer: "Se você não esperava este convite, pode ignorar este e-mail.",
    }),
    text: `${d.inviterName} convidou você para acessar ${d.orgName} no NEXORA como ${d.roleLabel}.\nAceite até ${expires}: ${d.link}\nSe você não esperava este convite, ignore este e-mail.`,
  };
}

export function contactNotificationEmail(d: { name: string; email: string; company?: string | null; phone?: string | null; message: string }): EmailContent {
  const rows = [["Nome", d.name], ["E-mail", d.email], ["Empresa", d.company ?? "—"], ["Telefone", d.phone ?? "—"]]
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#8a8a90;font-size:13px">${k}</td><td style="padding:4px 0;font-size:13px">${escapeHtml(v)}</td></tr>`)
    .join("");
  return {
    subject: `Novo contato pelo site: ${d.name}`,
    html: layout({
      title: "Nova mensagem pelo site",
      bodyHtml:
        `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px">${rows}</table>` +
        `<div style="white-space:pre-wrap;font-size:14px;line-height:1.6;background:#f7f7f6;border-radius:8px;padding:14px">${escapeHtml(d.message)}</div>`,
      footer: "Responda diretamente a este e-mail para falar com quem enviou. A mensagem também está em /admin › Contatos.",
    }),
    text: `Nova mensagem pelo site\nNome: ${d.name}\nE-mail: ${d.email}\nEmpresa: ${d.company ?? "—"}\nTelefone: ${d.phone ?? "—"}\n\n${d.message}`,
  };
}

export function noticeEmail(d: { title: string; message: string; cta?: { label: string; url: string } }): EmailContent {
  return {
    subject: d.title,
    html: layout({ title: d.title, bodyHtml: p(escapeHtml(d.message).replace(/\n/g, "<br>")), cta: d.cta }),
    text: `${d.title}\n\n${d.message}${d.cta ? `\n\n${d.cta.label}: ${d.cta.url}` : ""}`,
  };
}
