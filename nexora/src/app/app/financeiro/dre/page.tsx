import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { computeDre } from "@/lib/finance/dre";
import { money, percent } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { todayISO } from "@/lib/utils/dates";

export const metadata = { title: "DRE gerencial" };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default async function DrePage({ searchParams }: { searchParams: Promise<{ de?: string; ate?: string }> }) {
  const ctx = await requireModule("finance", "finance.read");
  const sp = await searchParams;
  const now = new Date();
  const from = sp.de && ISO.test(sp.de) ? sp.de : `${todayISO(now).slice(0, 4)}-01-01`;
  const to = sp.ate && ISO.test(sp.ate) ? sp.ate : todayISO(now);
  const { data } = await (await createClient()).rpc("dre_report", { p_org: ctx.org.id, p_from: from, p_to: to });
  const dre = computeDre((data ?? []).map((r) => ({ group: r.dre_group, category: r.category, type: r.type, amount: Number(r.amount) })));

  return (
    <div>
      <PageHeader
        title="DRE gerencial"
        description="Demonstrativo de resultado pelo regime de caixa (lançamentos liquidados)."
        breadcrumbs={[{ label: "Financeiro", href: "/app/financeiro" }, { label: "DRE" }]}
        actions={
          <form className="flex items-end gap-2">
            <label className="text-[12px] text-muted">De<Input type="date" name="de" defaultValue={from} className="mt-1 w-40" /></label>
            <label className="text-[12px] text-muted">Até<Input type="date" name="ate" defaultValue={to} className="mt-1 w-40" /></label>
            <Button type="submit" variant="outline">Aplicar</Button>
          </form>
        }
      />
      <Card className="overflow-hidden">
        <table className="w-full text-[13.5px]">
          <thead>
            <tr className="border-b border-border text-[11.5px] uppercase tracking-[0.04em] text-muted">
              <th className="px-5 py-2.5 text-left font-medium">Conta</th>
              <th className="px-5 py-2.5 text-right font-medium">Valor</th>
              <th className="w-28 px-5 py-2.5 text-right font-medium">% receita</th>
            </tr>
          </thead>
          <tbody>
            {dre.lines.map((l, i) => (
              <tr key={i} className={cn("border-b border-border last:border-0", l.kind === "total" && "bg-surface-2 font-semibold", l.kind === "result" && "bg-foreground text-background font-semibold")}>
                <td className={cn("px-5 py-2.5", l.kind === "detail" && "pl-10 text-muted")}>{l.label}</td>
                <td className={cn("px-5 py-2.5 text-right tabular", l.value < 0 && l.kind !== "result" && "text-danger")}>{money(l.value)}</td>
                <td className="px-5 py-2.5 text-right tabular text-muted">{dre.grossRevenue ? percent(l.value / dre.grossRevenue) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="mt-3 text-[12px] text-subtle">Classifique cada categoria em um grupo do DRE em Financeiro › Categorias para uma apuração precisa.</p>
    </div>
  );
}
