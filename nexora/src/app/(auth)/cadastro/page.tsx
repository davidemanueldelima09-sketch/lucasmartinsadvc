import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { parsePlanIntent } from "@/lib/plan-intent";
import { SignupForm } from "./form";

export const metadata = { title: "Criar conta" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ plano?: string; ciclo?: string }> }) {
  const sp = await searchParams;
  const intent = sp.plano ? parsePlanIntent(sp.plano, sp.ciclo) : null;
  let planName: string | null = null;
  if (intent) {
    const { data } = await (await createClient()).from("plans").select("name").eq("code", intent.plan).maybeSingle();
    planName = data?.name ?? null;
  }
  const chosen = intent && planName ? intent : null;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Crie sua conta</h1>
      <p className="mt-1.5 text-sm text-muted">
        14 dias grátis do plano Pro. Sem cartão de crédito. Já tem conta? <Link href="/login" className="font-medium text-primary-ink hover:underline">Entrar</Link>
      </p>
      {chosen && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary-soft px-3 py-1 text-[12.5px] text-primary-ink" data-testid="plan-chip">
          <span className="size-1.5 rounded-full bg-primary" />
          <span>Plano escolhido: <strong className="font-semibold">{planName}</strong> · {chosen.cycle === "yearly" ? "anual" : "mensal"}</span>
          <Link href="/planos" className="ml-1 text-muted underline-offset-2 hover:underline">alterar</Link>
        </p>
      )}
      <SignupForm plan={chosen?.plan} cycle={chosen?.cycle} />
      {chosen && <p className="mt-3 text-[12px] text-subtle">Nada é cobrado agora: você contrata o plano escolhido quando quiser, dentro do painel.</p>}
    </>
  );
}
