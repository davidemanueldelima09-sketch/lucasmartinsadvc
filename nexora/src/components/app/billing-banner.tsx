import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { subscriptionAllowsAccess, type OrgContext } from "@/lib/auth/context";

export function BillingBanner({ sub, canManage, trialDaysLeft }: { sub: OrgContext["subscription"]; canManage: boolean; trialDaysLeft: number | null }) {
  let msg: string | null = null;
  if (!sub || !subscriptionAllowsAccess(sub)) msg = "Modo somente leitura: a avaliação terminou ou o plano não está ativo. Contrate um plano para voltar a cadastrar e editar.";
  else if (sub.status === "past_due") msg = "Há uma cobrança em atraso. Regularize para evitar a suspensão do acesso.";
  else if (sub.status === "trialing" && trialDaysLeft !== null && trialDaysLeft <= 3)
    msg = trialDaysLeft === 0 ? "Seu período de avaliação terminou." : `Seu período de avaliação termina em ${trialDaysLeft} dia${trialDaysLeft > 1 ? "s" : ""}.`;
  if (!msg) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#ffe500]/40 bg-warning-soft px-4 py-2 text-[13px] text-warning-ink lg:px-8">
      <AlertTriangle className="size-4 shrink-0" />
      <span className="font-medium">{msg}</span>
      {canManage && (
        <Link href="/app/configuracoes/assinatura" className="ml-auto font-semibold underline underline-offset-4">Ver planos</Link>
      )}
    </div>
  );
}
