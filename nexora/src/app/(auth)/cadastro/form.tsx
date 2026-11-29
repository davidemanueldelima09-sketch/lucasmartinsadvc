"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/input";
import { signup, type AuthState } from "@/lib/actions/auth";

const schema = z.object({
  full_name: z.string().trim().min(3, "Informe seu nome completo"),
  email: z.string().trim().email("Informe um e-mail válido"),
  password: z.string().min(10, "Mínimo de 10 caracteres").regex(/[A-Za-z]/, "Inclua letras").regex(/\d/, "Inclua números"),
  terms: z.boolean().refine((v) => v, "Aceite os termos para continuar"),
});
type Values = z.infer<typeof schema>;

export function SignupForm({ plan, cycle, buyNow }: { plan?: string; cycle?: string; buyNow?: boolean } = {}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, {});
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues: { terms: false } });

  if (state.info) {
    return <p className="mt-8 rounded-lg border border-border bg-surface-2 p-4 text-sm leading-relaxed">{state.info}</p>;
  }

  // Validação imediata no cliente (RHF + Zod) e validação definitiva no servidor (server action).
  const onValid = (_: Values, e?: React.BaseSyntheticEvent) => {
    const form = e?.target as HTMLFormElement;
    const fd = new FormData(form);
    if ((form.elements.namedItem("terms") as HTMLInputElement).checked) fd.set("terms", "on");
    if (plan) fd.set("plano", plan);
    if (cycle) fd.set("ciclo", cycle);
    if (buyNow) fd.set("assinar", "1");
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={handleSubmit(onValid)} className="mt-8 space-y-4" noValidate>
      <Field label="Nome completo" htmlFor="full_name" error={errors.full_name?.message ?? state.fields?.full_name}>
        <Input id="full_name" autoComplete="name" className="h-10" aria-invalid={!!errors.full_name} {...register("full_name")} />
      </Field>
      <Field label="E-mail profissional" htmlFor="email" error={errors.email?.message ?? state.fields?.email}>
        <Input id="email" type="email" autoComplete="email" className="h-10" aria-invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field label="Senha" htmlFor="password" hint="Ao menos 10 caracteres, com letras e números." error={errors.password?.message ?? state.fields?.password}>
        <Input id="password" type="password" autoComplete="new-password" className="h-10" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <label className="flex items-start gap-2.5 text-[13px] leading-snug text-muted">
        <Checkbox className="mt-0.5" {...register("terms")} />
        <span>Li e aceito os <Link href="/termos" className="text-foreground underline underline-offset-2">Termos de uso</Link> e a <Link href="/privacidade" className="text-foreground underline underline-offset-2">Política de privacidade</Link>, e declaro ter 18 anos ou mais.</span>
      </label>
      {(errors.terms?.message || state.fields?.terms) && <p className="text-xs text-danger">{errors.terms?.message ?? state.fields?.terms}</p>}
      {state.error && <p className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger" role="alert">{state.error}</p>}
      <Button type="submit" size="lg" className="w-full" loading={pending}>Criar conta grátis</Button>
    </form>
  );
}
