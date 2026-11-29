import Link from "next/link";
import { Plus, Search, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState, ErrorState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { listResource, type ListParams } from "@/lib/resources/data";
import type { ResourceDef } from "@/lib/resources/types";
import type { OrgContext } from "@/lib/auth/context";
import { cn } from "@/lib/utils/cn";
import { Cell } from "./cell";

export async function ResourceList({
  def, ctx, params, headerExtra, breadcrumbs, rowAction,
}: { def: ResourceDef; ctx: OrgContext; params: ListParams; headerExtra?: React.ReactNode; breadcrumbs?: { label: string; href?: string }[]; rowAction?: (row: Record<string, unknown>) => React.ReactNode }) {
  const { rows, count, page, pages, error } = await listResource(def, ctx, params);
  const canWrite = ctx.permissions.has(`${def.area}.write`);
  const hasQuery = Boolean(params.q) || (def.filters ?? []).some((f) => params[f.key]);
  const qs = (p: number) => {
    const s = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && k !== "page" && s.set(k, v));
    s.set("page", String(p));
    return `?${s}`;
  };
  const rowHref = (id: string) => (def.detailPath ? def.detailPath(id) : `${def.basePath}/${id}`);

  return (
    <>
      <PageHeader
        title={def.title}
        description={def.description}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            {headerExtra}
            {canWrite && (
              <Button asChild>
                <Link href={`${def.basePath}/novo`}>
                  <Plus /> {def.feminine ? "Nova" : "Novo"} {def.singular}
                </Link>
              </Button>
            )}
          </>
        }
      />

      <Card>
        <form className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row sm:items-center" role="search">
          {def.searchColumns.length > 0 && (
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
              <Input name="q" defaultValue={params.q} placeholder={`Buscar ${def.title.toLowerCase()}…`} className="pl-9" aria-label="Buscar" />
            </div>
          )}
          {(def.filters ?? []).map((f) => (
            <div key={f.key} className="sm:w-44">
              <Select name={f.key} defaultValue={params[f.key] ?? ""} aria-label={f.label}>
                <option value="">{f.label}: todos</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </div>
          ))}
          <div className="flex gap-2">
            <Button type="submit" variant="outline">Filtrar</Button>
            {hasQuery && (
              <Button asChild variant="ghost">
                <Link href={def.basePath}>Limpar</Link>
              </Button>
            )}
          </div>
        </form>

        {error ? (
          <div className="p-4"><ErrorState description="Tente novamente em instantes." /></div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Inbox />}
            title={hasQuery ? "Nenhum resultado para os filtros" : `Nenhum ${def.singular} cadastrado`}
            description={hasQuery ? "Ajuste a busca ou limpe os filtros." : def.emptyHint ?? def.description}
            action={!hasQuery && canWrite ? (
              <Button asChild size="sm"><Link href={`${def.basePath}/novo`}><Plus /> Cadastrar {def.feminine ? "a primeira" : "o primeiro"}</Link></Button>
            ) : undefined}
          />
        ) : (
          <Table>
            <THead>
              <TR className="hover:bg-transparent">
                {def.columns.map((c) => (
                  <TH key={c.key} className={cn(c.align === "right" && "text-right")}>{c.label}</TH>
                ))}
                {rowAction && <TH className="w-px"><span className="sr-only">Ações</span></TH>}
              </TR>
            </THead>
            <TBody>
              {rows.map((row) => (
                <TR key={String(row.id)} className="group">
                  {def.columns.map((c, i) => (
                    <TD key={c.key} className={cn(c.align === "right" && "text-right", c.className, i > 0 && "text-[13.5px]")}>
                      {c.primary || i === 0 ? (
                        <Link href={rowHref(String(row.id))} className="font-medium text-foreground decoration-primary/60 underline-offset-4 group-hover:underline">
                          <Cell col={c} row={row} />
                        </Link>
                      ) : (
                        <Cell col={c} row={row} />
                      )}
                    </TD>
                  ))}
                  {rowAction && <TD className="whitespace-nowrap text-right">{rowAction(row)}</TD>}
                </TR>
              ))}
            </TBody>
          </Table>
        )}

        <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[12.5px] text-muted">
          <span className="tabular">{count.toLocaleString("pt-BR")} registro{count === 1 ? "" : "s"}</span>
          {pages > 1 && (
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm" className={cn(page <= 1 && "pointer-events-none opacity-40")}>
                <Link href={qs(page - 1)} aria-disabled={page <= 1}>Anterior</Link>
              </Button>
              <span className="tabular">{page} / {pages}</span>
              <Button asChild variant="outline" size="sm" className={cn(page >= pages && "pointer-events-none opacity-40")}>
                <Link href={qs(page + 1)} aria-disabled={page >= pages}>Próxima</Link>
              </Button>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
