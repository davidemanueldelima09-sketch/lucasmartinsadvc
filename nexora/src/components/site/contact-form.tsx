"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";
import { sendContact, type ContactState } from "@/lib/actions/contact";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, {});

  if (state.ok) {
    return (
      <div className="flex flex-col items-start rounded-xl border border-border bg-surface p-8" role="status">
        <CheckCircle2 className="size-7 text-success" />
        <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em]">Mensagem recebida.</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-muted">Nossa equipe responde em até 1 dia útil no e-mail informado.</p>
      </div>
    );
  }

  const f = state.fields ?? {};
  return (
    <form action={action} className="relative space-y-5 rounded-xl border border-border bg-surface p-6 sm:p-8" noValidate>
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <label htmlFor="website">Não preencha este campo</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nome" htmlFor="name" required error={f.name}>
          <Input id="name" name="name" autoComplete="name" className="h-10" aria-invalid={!!f.name} />
        </Field>
        <Field label="E-mail" htmlFor="email" required error={f.email}>
          <Input id="email" name="email" type="email" autoComplete="email" className="h-10" aria-invalid={!!f.email} />
        </Field>
        <Field label="Empresa" htmlFor="company" error={f.company}>
          <Input id="company" name="company" autoComplete="organization" className="h-10" />
        </Field>
        <Field label="Telefone / WhatsApp" htmlFor="phone" error={f.phone}>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" className="h-10" aria-invalid={!!f.phone} />
        </Field>
      </div>
      <Field label="Como podemos ajudar?" htmlFor="message" required error={f.message}>
        <Textarea id="message" name="message" rows={5} maxLength={4000} aria-invalid={!!f.message} placeholder="Conte sobre sua empresa, segmento e o que precisa organizar." />
      </Field>
      <label className="flex items-start gap-2.5 text-[13px] leading-snug text-muted">
        <Checkbox name="consent" className="mt-0.5" />
        <span>Concordo que o NEXORA use estes dados apenas para responder a este contato, conforme a <a href="/privacidade" className="text-foreground underline underline-offset-2">Política de privacidade</a>.</span>
      </label>
      {f.consent && <p className="-mt-3 text-xs text-danger">{f.consent}</p>}
      {state.error && <p className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger" role="alert">{state.error}</p>}
      <Button type="submit" size="lg" loading={pending} className="w-full sm:w-auto">Enviar mensagem</Button>
    </form>
  );
}
