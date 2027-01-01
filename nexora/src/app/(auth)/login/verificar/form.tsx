"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export function VerifyForm({ next }: { next: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code)) return setError("Digite os 6 números do código.");
    setPending(true);
    const supabase = createClient();
    const { data: factors, error: fErr } = await supabase.auth.mfa.listFactors();
    const totp = factors?.totp?.find((f) => f.status === "verified");
    if (fErr || !totp) { setPending(false); return setError("Nenhum autenticador encontrado. Entre novamente."); }
    const { error: vErr } = await supabase.auth.mfa.challengeAndVerify({ factorId: totp.id, code });
    if (vErr) { setPending(false); return setError("Código inválido ou expirado. Tente o código atual do app."); }
    router.replace(next);
    router.refresh();
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
      <Field label="Código" htmlFor="code" error={error ?? undefined}>
        <Input id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} className="h-12 text-center font-mono text-[22px] tracking-[0.5em]"
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-invalid={!!error} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Verificar e entrar</Button>
      <button type="button" onClick={signOut} className="w-full text-center text-[13px] text-muted hover:text-foreground">Entrar com outra conta</button>
    </form>
  );
}
