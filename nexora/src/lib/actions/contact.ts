"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";
import { contactNotificationEmail } from "@/lib/email/templates";

export type ContactState = { ok?: boolean; error?: string; fields?: Record<string, string> };

const schema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(120),
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido").max(160),
  company: z.string().trim().max(120).optional().transform((v) => v || null),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .refine((v) => !v || /^[\d\s()+-]{8,30}$/.test(v), "Telefone inválido")
    .transform((v) => v || null),
  message: z.string().trim().min(10, "Conte um pouco mais (mínimo 10 caracteres)").max(4000),
  consent: z.literal("on", { error: "É preciso concordar com o uso dos dados para retorno" }),
});

export async function sendContact(_: ContactState, fd: FormData): Promise<ContactState> {
  // Honeypot: bots preenchem campos ocultos. Responde sucesso sem gravar.
  if (String(fd.get("website") ?? "").length > 0) return { ok: true };

  const parsed = schema.safeParse({
    name: fd.get("name") ?? "",
    email: fd.get("email") ?? "",
    company: fd.get("company") ?? "",
    phone: fd.get("phone") ?? "",
    message: fd.get("message") ?? "",
    consent: fd.get("consent") ?? "",
  });
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    parsed.error.issues.forEach((i) => (fields[String(i.path[0])] ??= i.message));
    return { error: "Revise os campos destacados.", fields };
  }

  const ip = await clientIp();
  if (!(await rateLimit(`contact:${ip}`, 5, 3600))) {
    return { error: "Recebemos várias mensagens desta rede. Tente novamente em uma hora." };
  }

  const { consent: _consent, ...row } = parsed.data;
  void _consent;
  const { error } = await createAdminClient().from("contact_requests").insert(row);
  if (error) return { error: "Não foi possível enviar agora. Tente novamente em instantes." };

  // Aviso à equipe comercial — falhas aqui não afetam quem enviou (a mensagem já está salva).
  const inbox = process.env.CONTACT_INBOX_EMAIL;
  if (inbox) {
    try {
      const mail = contactNotificationEmail(row);
      await sendEmail({ to: inbox, replyTo: row.email, ...mail });
    } catch {
      // ignorado de propósito
    }
  }
  return { ok: true };
}
