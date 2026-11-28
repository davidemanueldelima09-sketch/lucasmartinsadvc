import { requireOrg } from "@/lib/auth/context";
import { moduleChoices } from "@/lib/modules";
import { ModulePicker } from "@/components/app/module-picker";

export const metadata = { title: "Módulos" };

export default async function ModulesSettings({ searchParams }: { searchParams: Promise<{ ativar?: string }> }) {
  const ctx = await requireOrg();
  const { ativar } = await searchParams;
  const choices = await moduleChoices(ctx.org.id, ctx.org.segment_id);
  const wanted = ativar ? choices.find((c) => c.key === ativar) : null;
  return (
    <div>
      {wanted && !wanted.enabled && (
        <p className="mb-4 rounded-lg border border-[#ffe500]/50 bg-warning-soft px-4 py-3 text-[13px] text-warning-ink">
          O módulo <strong>{wanted.name}</strong> não está ativo para sua empresa. {ctx.permissions.has("settings.manage") ? "Selecione-o abaixo e salve." : "Peça a um administrador para ativá-lo."}
        </p>
      )}
      <p className="max-w-2xl text-[13.5px] text-muted">Ative apenas o que sua operação usa — o menu se adapta. Módulos fora do plano ficam disponíveis após o upgrade. Desativar um módulo não apaga dados.</p>
      <ModulePicker choices={choices} planRank={ctx.subscription?.plan.rank ?? 0} readOnly={!ctx.permissions.has("settings.manage")} />
    </div>
  );
}
