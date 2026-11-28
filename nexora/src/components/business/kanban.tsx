"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { moveOpportunity } from "@/lib/actions/business";
import { date, money } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

type Stage = { id: string; name: string; kind: string; probability: number };
type CardT = { id: string; title: string; value: number; stageId: string; customer: string; due: string | null };

export function Kanban({ stages, cards, canWrite }: { stages: Stage[]; cards: CardT[]; canWrite: boolean }) {
  const [optimistic, move] = useOptimistic(cards, (state, { id, stageId }: { id: string; stageId: string }) =>
    state.map((c) => (c.id === id ? { ...c, stageId } : c)),
  );
  const [over, setOver] = useState<string | null>(null);
  const [, start] = useTransition();

  const drop = (stageId: string, id: string) => {
    const card = optimistic.find((c) => c.id === id);
    if (!card || card.stageId === stageId) return;
    start(async () => {
      move({ id, stageId });
      const res = await moveOpportunity(id, stageId);
      if (res && "error" in res && res.error) toast.error(res.error);
    });
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-4 scrollbar-thin lg:-mx-8 lg:px-8">
      <div className="flex min-w-max gap-3">
        {stages.map((s) => {
          const list = optimistic.filter((c) => c.stageId === s.id);
          const total = list.reduce((a, c) => a + c.value, 0);
          return (
            <section
              key={s.id}
              aria-label={s.name}
              onDragOver={(e) => { if (canWrite) { e.preventDefault(); setOver(s.id); } }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); setOver(null); drop(s.id, e.dataTransfer.getData("text/plain")); }}
              className={cn("flex w-[272px] flex-col rounded-xl border border-border bg-surface-2/60 transition-colors", over === s.id && "border-primary/50 bg-primary-soft/40")}
            >
              <header className="px-3.5 pb-2 pt-3">
                <div className="flex items-center gap-2">
                  <span className={cn("size-2 rounded-full", s.kind === "won" ? "bg-success" : s.kind === "lost" ? "bg-subtle" : "bg-primary")} />
                  <h2 className="text-[13px] font-semibold">{s.name}</h2>
                  <span className="ml-auto rounded-full bg-surface px-1.5 text-[11.5px] text-muted ring-1 ring-border tabular">{list.length}</span>
                </div>
                <p className="mt-1 text-[12px] text-muted tabular">
                  {money(total)}{s.kind === "open" && <span className="text-subtle"> · ponderado {money((total * s.probability) / 100)}</span>}
                </p>
              </header>
              <div className="flex min-h-24 flex-1 flex-col gap-2 px-2 pb-2">
                {list.map((c) => (
                  <article
                    key={c.id}
                    draggable={canWrite}
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                    className={cn("rounded-lg border border-border bg-surface p-3 shadow-card", canWrite && "cursor-grab active:cursor-grabbing")}
                  >
                    <Link href={`/app/crm/oportunidades/${c.id}`} className="block text-[13px] font-medium leading-snug hover:underline">{c.title}</Link>
                    <p className="mt-0.5 truncate text-[12px] text-muted">{c.customer}</p>
                    <div className="mt-2.5 flex items-center justify-between text-[12px]">
                      <span className="font-semibold tabular">{money(c.value)}</span>
                      {c.due && <span className="text-subtle">{date(c.due)}</span>}
                    </div>
                    {canWrite && (
                      <label className="sr-only" htmlFor={`mv-${c.id}`}>Mover para etapa</label>
                    )}
                    {canWrite && (
                      <select
                        id={`mv-${c.id}`}
                        className="sr-only focus:not-sr-only focus:mt-2 focus:w-full focus:rounded focus:border focus:border-border focus:p-1 focus:text-[12px]"
                        value={c.stageId}
                        onChange={(e) => drop(e.target.value, c.id)}
                      >
                        {stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
                      </select>
                    )}
                  </article>
                ))}
                {list.length === 0 && <p className="grid flex-1 place-items-center rounded-lg border border-dashed border-border-strong py-6 text-[12px] text-subtle">Arraste para cá</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
