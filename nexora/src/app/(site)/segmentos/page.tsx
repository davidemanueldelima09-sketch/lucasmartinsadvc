import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Container, PageIntro } from "@/components/site/section";
import { Icon } from "@/components/app/icon";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Segmentos", description: "Módulos recomendados pelo NEXORA para cada segmento de negócio." };

const LEVEL = {
  essential: { label: "Essencial", tone: "pink" as const },
  recommended: { label: "Recomendado", tone: "purple" as const },
  optional: { label: "Opcional", tone: "neutral" as const },
};

export default async function SegmentsPage() {
  const supabase = await createClient();
  const [{ data: segments }, { data: recs }] = await Promise.all([
    supabase.from("segments").select("id, code, name, description, icon").order("sort_order"),
    supabase.from("segment_module_recommendations").select("segment_id, level, reason, modules(name, sort_order)"),
  ]);
  const order = { essential: 0, recommended: 1, optional: 2 };

  return (
    <>
      <PageIntro
        eyebrow="Segmentos"
        title={<>Configurado para o seu tipo de negócio <span className="text-muted">desde o primeiro acesso.</span></>}
        description="Ao criar a conta você escolhe o segmento. O NEXORA marca os módulos essenciais e sugere os demais — você revisa e decide o que ativar."
      />
      <Container className="py-16">
        <div className="grid gap-4 md:grid-cols-2">
          {(segments ?? []).map((s) => {
            const items = (recs ?? [])
              .filter((r) => r.segment_id === s.id)
              .sort((a, b) => order[a.level] - order[b.level] || (a.modules?.sort_order ?? 0) - (b.modules?.sort_order ?? 0));
            return (
              <article key={s.code} id={s.code} className="min-w-0 scroll-mt-20 rounded-xl border border-border bg-surface p-5 sm:p-6">
                <div className="flex items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-foreground text-background"><Icon name={s.icon} className="size-[18px]" /></span>
                  <div>
                    <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{s.name}</h2>
                    <p className="mt-0.5 text-[13.5px] text-muted">{s.description}</p>
                  </div>
                </div>
                <ul className="mt-5 divide-y divide-border border-t border-border">
                  {items.map((r) => (
                    <li key={r.modules?.name} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 py-2.5 text-[13.5px] sm:grid-cols-[7rem_1fr_auto]">
                      <span className="font-medium">{r.modules?.name}</span>
                      <span className="col-span-2 row-start-2 min-w-0 text-muted sm:col-span-1 sm:row-start-auto sm:truncate">{r.reason}</span>
                      <Badge tone={LEVEL[r.level].tone} className="justify-self-end">{LEVEL[r.level].label}</Badge>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-xl bg-[#0b0b0d] p-8 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-[20px] font-semibold tracking-[-0.02em]">Não encontrou o seu segmento?</p>
            <p className="mt-1 text-[14px] text-white/60">Os módulos são combináveis. Comece com um segmento próximo e ajuste depois.</p>
          </div>
          <Button asChild size="lg"><Link href="/cadastro">Criar conta <ArrowRight /></Link></Button>
        </div>
      </Container>
    </>
  );
}
