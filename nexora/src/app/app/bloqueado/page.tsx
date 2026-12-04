import { redirect } from "next/navigation";
import Link from "next/link";
import { CreditCard, Download, ExternalLink, Lock } from "lucide-react";
import { requireOrg, subscriptionAllowsAccess } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { money } from "@/lib/utils/format";

export const metadata = { title: "Acesso bloqueado" };

export default async function Blocked() {
  const ctx = await requireOrg();
  const sub = ctx.subscription;
  if (subscriptionAllowsAccess(sub)) redirect("/app");
  const { data: tx } = await (await createClient()).from("payment_transactions").select("value, invoice_url")
    .eq("organization_id", ctx.org.id).in("status", ["pending", "overdue"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const canPay = ctx.permissions.has("billing.manage");

  const [title, text] =
    sub?.status === "trialing" ? ["Seu teste grátis acabou", `O período de teste do plano ${sub.plan.name} terminou. Assine para continuar usando o NEXORA — seus dados estão guardados.`]
    : sub?.status === "pending" ? ["Aguardando pagamento", "Assim que o pagamento for confirmado, o painel é liberado automaticamente."]
    : sub?.status === "past_due" ? ["Pagamento em atraso", "Regularize a cobrança em aberto para voltar a usar o painel."]
    : ["Assinatura encerrada", "Assine um plano para voltar a usar o painel. Seus dados continuam guardados pelo prazo de retenção."];

  return (
    <div className="mx-auto max-w-xl py-10">
      <Card>
        <CardBody className="pt-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary"><Lock className="size-6" /></span>
          <h1 className="mt-5 font-display text-[26px] font-bold tracking-[-0.03em]">{title}</h1>
          <p className="mx-auto mt-2 max-w-md text-[14.5px] text-muted">{text}</p>
          {tx?.invoice_url && (
            <a href={tx.invoice_url} target="_blank" rel="noopener noreferrer" className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary-soft px-4 py-3 text-left text-[13.5px] text-primary-ink">
              <span><strong>Cobrança em aberto</strong> de {money(Number(tx.value))} — pagar agora</span><ExternalLink className="size-4 shrink-0" />
            </a>
          )}
          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {canPay ? (
              <Button asChild size="lg"><Link href="/app/configuracoes/assinatura#contratar"><CreditCard /> Assinar para continuar</Link></Button>
            ) : <p className="text-[13px] text-muted">Peça ao responsável pela empresa para assinar um plano.</p>}
            <Button asChild size="lg" variant="outline"><Link href="/app/configuracoes/privacidade"><Download /> Cancelar e baixar meus dados</Link></Button>
          </div>
          <p className="mt-5 text-[12px] text-subtle">Em “Cancelar e baixar meus dados” você exporta tudo e pode excluir a empresa definitivamente.</p>
        </CardBody>
      </Card>
    </div>
  );
}
