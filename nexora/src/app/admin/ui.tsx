import Link from "next/link";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeTone } from "@/components/ui/badge";

export const SUB_BADGE: Record<string, [string, BadgeTone]> = {
  trialing: ["Avaliação", "purple"], pending: ["Aguardando", "yellow"], active: ["Ativa", "green"],
  past_due: ["Em atraso", "red"], canceled: ["Cancelada", "neutral"], expired: ["Expirada", "neutral"],
};

export function StatusBadge({ map, value }: { map: Record<string, [string, BadgeTone]>; value: string | null | undefined }) {
  if (!value) return <span className="text-subtle">—</span>;
  const [l, t] = map[value] ?? [value, "neutral" as BadgeTone];
  return <Badge tone={t} dot>{l}</Badge>;
}

export function AdminFilter({ q, status, options, base, search = true }: { q?: string; status?: string; options?: { value: string; label: string }[]; base: string; search?: boolean }) {
  return (
    <form className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row" role="search">
      {search && <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
        <Input name="q" defaultValue={q} placeholder="Buscar…" className="pl-9" aria-label="Buscar" />
      </div>}
      {options && (
        <div className={search ? "sm:w-48" : "sm:w-64"}>
          <Select name="status" defaultValue={status ?? ""} aria-label="Status">
            <option value="">Todos os status</option>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>
      )}
      <Button type="submit" variant="outline">Filtrar</Button>
      {(q || status) && <Button asChild variant="ghost"><Link href={base}>Limpar</Link></Button>}
    </form>
  );
}

export const clean = (q?: string) => (q ?? "").replace(/[,()"'\\%*:]/g, " ").trim().slice(0, 80);
