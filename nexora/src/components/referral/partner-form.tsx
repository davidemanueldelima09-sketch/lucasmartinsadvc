"use client";
import { useActionState } from "react";
import Link from "next/link";
import { applyPartner, type PartnerState } from "@/lib/actions/referrals";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";

export function PartnerForm({ defaults }: { defaults?: { name?: string; phone?: string } }) {
  const [state, action, pending] = useActionState<PartnerState, FormData>(applyPartner, {});
  if (state.ok) return <p className="rounded-lg bg-success-soft px-4 py-3 text-[14px] text-success">Cadastro enviado. Avisaremos quando a parceria for aprovada.</p>;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nome ou razão social" htmlFor="name" required error={state.fields?.name} className="sm:col-span-2">
        <Input id="name" name="name" defaultValue={defaults?.name} required maxLength={160} />
      </Field>
      <Field label="CPF ou CNPJ" htmlFor="document" required error={state.fields?.document}>
        <Input id="document" name="document" inputMode="numeric" placeholder="Somente números" required />
      </Field>
      <Field label="WhatsApp" htmlFor="phone" error={state.fields?.phone}>
        <Input id="phone" name="phone" inputMode="tel" defaultValue={defaults?.phone} placeholder="(11) 99999-0000" />
      </Field>
      <Field label="Tipo da chave PIX" htmlFor="pix_type" required error={state.fields?.pix_type}>
        <Select id="pix_type" name="pix_type" defaultValue="" required>
          <option value="" disabled>Escolha</option>
          <option value="CPF">CPF</option><option value="CNPJ">CNPJ</option><option value="EMAIL">E-mail</option>
          <option value="PHONE">Celular</option><option value="EVP">Chave aleatória</option>
        </Select>
      </Field>
      <Field label="Chave PIX para receber as comissões" htmlFor="pix" required error={state.fields?.pix} hint="De preferência no mesmo CPF/CNPJ informado.">
        <Input id="pix" name="pix" required maxLength={140} />
      </Field>
      <label className="flex items-start gap-2.5 text-[13px] text-muted sm:col-span-2">
        <input type="checkbox" name="accept" className="mt-0.5 size-4 accent-[var(--primary)]" required />
        <span>Li e aceito as <Link href="/parceiros#regras" className="font-medium text-primary-ink underline" target="_blank">regras do programa</Link>, os <Link href="/termos" className="font-medium text-primary-ink underline" target="_blank">Termos de uso</Link> e a <Link href="/privacidade" className="font-medium text-primary-ink underline" target="_blank">Política de privacidade</Link>.</span>
      </label>
      {state.fields?.accept && <p className="text-[12.5px] text-danger sm:col-span-2">{state.fields.accept}</p>}
      {state.error && !state.fields && <p className="text-[13px] text-danger sm:col-span-2">{state.error}</p>}
      <div className="sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? "Enviando…" : "Quero ser parceiro"}</Button></div>
    </form>
  );
}
