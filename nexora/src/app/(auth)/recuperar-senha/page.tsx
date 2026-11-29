"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { requestPasswordReset, type AuthState } from "@/lib/actions/auth";

export default function ResetPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Recuperar senha</h1>
      <p className="mt-1.5 text-sm text-muted">Enviaremos um link seguro para redefinir sua senha.</p>
      {state.info ? (
        <p className="mt-8 rounded-lg border border-border bg-surface-2 p-4 text-sm">{state.info}</p>
      ) : (
        <form action={action} className="mt-8 space-y-4">
          <Field label="E-mail" htmlFor="email"><Input id="email" name="email" type="email" required className="h-10" /></Field>
          {state.error && <p className="text-[13px] text-danger">{state.error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={pending}>Enviar link</Button>
        </form>
      )}
      <Link href="/login" className="mt-6 block text-center text-[13px] text-muted hover:text-foreground">Voltar para o login</Link>
    </>
  );
}
