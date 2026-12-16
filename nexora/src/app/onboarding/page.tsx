import { NICHES, NICHE_GROUPS } from "@/lib/niches";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { START_COOKIE, readStartCookie } from "@/lib/plan-intent";
import { getOrgContext, requireUser } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { CompanyForm } from "./company-form";

export const metadata = { title: "Configurar empresa" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ nova?: string }> }) {
  const user = await requireUser();
  const { nova } = await searchParams;
  const ctx = await getOrgContext();
  if (ctx && !nova) redirect(ctx.org.onboarding_completed_at ? "/app" : "/onboarding/modulos");
  const start = readStartCookie((await cookies()).get(START_COOKIE)?.value);
  if (!start) redirect(`/onboarding/plano${nova ? "?nova=1" : ""}`);
  const supabase = await createClient();
  const [{ data: segments }, { count: accepted }] = await Promise.all([
    supabase.from("segments").select("code, name, description, icon").order("sort_order"),
    supabase.from("legal_acceptances").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("document", "terms"),
  ]);
  return (
    <>
      <Steps current={2} subscribe={start === "subscribe"} />
      <h1 className="mt-8 text-[28px] font-semibold tracking-[-0.03em]">Vamos montar o NEXORA da sua empresa</h1>
      <p className="mt-2 max-w-xl text-[15px] text-muted">Com base no seu segmento, recomendamos os módulos certos. Você revisa tudo antes de ativar.</p>
      <CompanyForm segments={segments ?? []} niches={NICHES.map(({ slug, name, group, segment, icon }) => ({ slug, name, group, segment, icon }))} groups={NICHE_GROUPS} needsTerms={!accepted} documentRequired={start === "subscribe"} />
    </>
  );
}

export function Steps({ current, subscribe }: { current: number; subscribe?: boolean }) {
  const steps = subscribe ? ["Plano", "Sua empresa", "Pagamento", "Módulos"] : ["Plano", "Sua empresa", "Módulos"];
  return (
    <ol className="flex flex-wrap items-center gap-2 text-[13px] sm:gap-3">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2 sm:gap-3">
          <span className={`grid size-6 place-items-center rounded-full text-[12px] font-semibold ${i + 1 <= current ? "bg-foreground text-background" : "border border-border-strong text-muted"}`}>{i + 1}</span>
          <span className={i + 1 === current ? "font-medium" : "text-muted"}>{s}</span>
          {i < steps.length - 1 && <span className="h-px w-4 bg-border-strong sm:w-10" />}
        </li>
      ))}
    </ol>
  );
}
