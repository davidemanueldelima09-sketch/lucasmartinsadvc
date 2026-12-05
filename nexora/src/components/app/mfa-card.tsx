"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type Enroll = { factorId: string; qr: string; secret: string };

/** Verificação em duas etapas (TOTP). Obrigatória para superadmin; recomendada para proprietários. */
export function MfaCard({ required }: { required?: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [enroll, setEnroll] = useState<Enroll | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [tick, setTick] = useState(0);
  const load = () => setTick((t) => t + 1);
  useEffect(() => {
    let alive = true;
    createClient().auth.mfa.listFactors().then(({ data }) => {
      if (!alive) return;
      setActive(data?.totp?.find((f) => f.status === "verified")?.id ?? null);
      setLoading(false);
    });
    return () => { alive = false; };
  }, [tick]);

  async function start() {
    setBusy(true); setMsg(null);
    const supabase = createClient();
    // remove tentativas antigas não concluídas
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `NEXORA ${new Date().toLocaleDateString("pt-BR")}` });
    setBusy(false);
    if (error || !data) return setMsg({ tone: "err", text: "Não foi possível iniciar. Tente novamente." });
    setEnroll({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!enroll || !/^\d{6}$/.test(code)) return setMsg({ tone: "err", text: "Digite os 6 números do app." });
    setBusy(true);
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: enroll.factorId, code });
    setBusy(false);
    if (error) return setMsg({ tone: "err", text: "Código inválido. Confira o horário do celular e tente o código atual." });
    setEnroll(null); setCode("");
    setMsg({ tone: "ok", text: "Verificação em duas etapas ativada. Ela será pedida a cada novo login." });
    load();
  }

  async function disable() {
    if (!active || !window.confirm("Desativar a verificação em duas etapas? Sua conta ficará menos protegida.")) return;
    setBusy(true);
    const { error } = await createClient().auth.mfa.unenroll({ factorId: active });
    setBusy(false);
    if (error) return setMsg({ tone: "err", text: "Para desativar, entre novamente usando o código do app." });
    setMsg({ tone: "ok", text: "Verificação em duas etapas desativada." });
    load();
  }

  return (
    <Card className={required && !active ? "border-primary/50" : undefined}>
      <CardHeader title="Verificação em duas etapas" description="Além da senha, um código do app autenticador no celular é pedido ao entrar."
        action={loading ? null : active ? <Badge tone="green">Ativada</Badge> : <Badge tone={required ? "pink" : "neutral"}>{required ? "Obrigatória" : "Desativada"}</Badge>} />
      <CardBody className="space-y-4">
        {required && !active && <p className="rounded-md bg-primary-soft px-3 py-2 text-[13px] text-primary-ink">Contas de superadmin precisam ativar a verificação em duas etapas para acessar o painel administrativo.</p>}
        {!enroll && !active && !loading && (
          <Button onClick={start} loading={busy}><ShieldCheck /> Ativar com app autenticador</Button>
        )}
        {enroll && (
          <form onSubmit={verify} className="space-y-4">
            <ol className="list-decimal space-y-1 pl-5 text-[13px] text-muted">
              <li>Abra o Google Authenticator, Microsoft Authenticator ou 1Password.</li>
              <li>Escaneie o QR code (ou digite a chave manualmente).</li>
              <li>Digite o código de 6 dígitos que aparecer.</li>
            </ol>
            <div className="flex flex-wrap items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={enroll.qr} alt="QR code para o app autenticador" className="size-40 rounded-lg border border-border bg-white p-2" />
              <code className="break-all rounded-md bg-surface-2 px-2 py-1 font-mono text-[12px]">{enroll.secret}</code>
            </div>
            <Field label="Código do app" htmlFor="mfa-code">
              <Input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="max-w-[180px] text-center font-mono tracking-[0.4em]"
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
            </Field>
            <div className="flex gap-2"><Button type="submit" loading={busy}>Confirmar e ativar</Button><Button type="button" variant="ghost" onClick={() => setEnroll(null)}>Cancelar</Button></div>
          </form>
        )}
        {active && <Button variant="outline" onClick={disable} loading={busy}>Desativar</Button>}
        {msg && <p className={msg.tone === "ok" ? "text-[13px] text-success" : "text-[13px] text-danger"} role="status">{msg.text}</p>}
      </CardBody>
    </Card>
  );
}
