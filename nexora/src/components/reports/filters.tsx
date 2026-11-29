import Link from "next/link";
import { CalendarRange, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "@/components/ui/dropdown";
import { addDays } from "./params";
import type { ReportTab, ReportType } from "./params";

function preset(months: number, today: string) {
  const d = new Date(`${today}T12:00:00Z`);
  const from = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - (months - 1), 1)).toISOString().slice(0, 10);
  return { from, to: today };
}

const EXPORTS: Record<ReportTab, { type: ReportType; label: string }[]> = {
  vendas: [{ type: "vendas", label: "Pedidos do período" }, { type: "produtos", label: "Produtos mais vendidos" }],
  financeiro: [{ type: "financeiro", label: "Fluxo de caixa mensal" }, { type: "dre", label: "DRE gerencial" }],
  estoque: [{ type: "estoque", label: "Posição de estoque" }],
  clientes: [{ type: "clientes", label: "Ranking de clientes" }],
};

export function ReportFilters({ tab, from, to, today }: { tab: ReportTab; from: string; to: string; today: string }) {
  const presets = [
    { label: "Este mês", ...preset(1, today) },
    { label: "3 meses", ...preset(3, today) },
    { label: "6 meses", ...preset(6, today) },
    { label: "12 meses", ...preset(12, today) },
  ];
  const q = (p: Record<string, string>) => `?${new URLSearchParams({ tab, from, to, ...p })}`;
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-border bg-surface p-1 scrollbar-thin">
        {presets.map((p) => {
          const active = p.from === from && p.to === to;
          return (
            <Link key={p.label} href={q({ from: p.from, to: p.to })} aria-current={active ? "true" : undefined}
              className={`flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-center sm:flex-none text-[12.5px] font-medium transition-colors ${active ? "bg-foreground text-background" : "text-muted hover:bg-surface-2 hover:text-foreground"}`}>
              {p.label}
            </Link>
          );
        })}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <form className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:w-auto" aria-label="Período personalizado">
          <input type="hidden" name="tab" value={tab} />
          <CalendarRange className="hidden size-4 text-subtle lg:block" aria-hidden />
          <Input type="date" name="from" defaultValue={from} max={today} aria-label="Data inicial" className="h-8 min-w-0 px-2 text-[12.5px] sm:w-[140px] sm:px-3 sm:text-[13px]" />
          <span className="text-[12px] text-subtle">até</span>
          <Input type="date" name="to" defaultValue={to} max={addDays(today, 0)} aria-label="Data final" className="h-8 min-w-0 px-2 text-[12.5px] sm:w-[140px] sm:px-3 sm:text-[13px]" />
          <Button type="submit" variant="outline" size="sm">Aplicar</Button>
        </form>
        <Dropdown>
          <DropdownTrigger asChild>
            <Button size="sm" variant="inverse" className="w-full sm:w-auto"><Download /> Exportar</Button>
          </DropdownTrigger>
          <DropdownContent className="w-64">
            {EXPORTS[tab].map((e, i) => (
              <div key={e.type}>
                {i > 0 && <DropdownSeparator />}
                <DropdownLabel>{e.label}</DropdownLabel>
                <DropdownItem asChild><a href={`/api/reports/${e.type}?format=xlsx&from=${from}&to=${to}`} download>Excel (.xlsx)</a></DropdownItem>
                <DropdownItem asChild><a href={`/api/reports/${e.type}?format=pdf&from=${from}&to=${to}`} download>PDF</a></DropdownItem>
              </div>
            ))}
          </DropdownContent>
        </Dropdown>
      </div>
    </div>
  );
}
