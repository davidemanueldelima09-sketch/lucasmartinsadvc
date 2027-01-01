"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PROSPECT_CATEGORIES, UFS } from "@/lib/prospecting";
import type { ProspectResult } from "@/lib/prospecting-server";
import { runProspectSearch } from "./actions";
import { ProspectResults } from "./results";

type Form = { uf: string; cidade: string; segmento: string; q: string };

export function ProspectSearch({ initial, messages }: { initial: Form; messages: { empresa: string; contador: string } }) {
  const [form, setForm] = useState<Form>(initial);
  const [searched, setSearched] = useState<Form | null>(null);
  const [result, setResult] = useState<ProspectResult | null>(null);
  const [pending, start] = useTransition();
  const [seconds, setSeconds] = useState(0);
  const auto = useRef(false);

  const search = useCallback((f: Form) => {
    if (!f.uf || !f.segmento) return;
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    window.history.replaceState(null, "", `?${qs}`);
    setSearched(f);
    setResult(null);
    start(async () => {
      try {
        setResult(await runProspectSearch(f));
      } catch {
        setResult({ ok: false, error: "A busca foi interrompida. Tente de novo em alguns segundos.", details: [] });
      }
    });
  }, []);

  // busca automática quando a página abre com filtros no endereço
  useEffect(() => {
    if (auto.current) return;
    auto.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dispara a busca vinda do endereço (link compartilhado/recarregar)
    if (initial.uf && initial.segmento) search(initial);
  }, [initial, search]);

  useEffect(() => {
    if (!pending) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- contador de tempo da busca
    setSeconds(0);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [pending]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isAccountant = searched?.segmento === "contabilidade";
  const city = searched?.cidade.trim();

  return (
    <>
      <Card className="mb-5">
        <form
          className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.7fr_1fr_1fr_auto] lg:items-end"
          role="search"
          onSubmit={(e) => { e.preventDefault(); search(form); }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="segmento">Segmento</Label>
            <Select id="segmento" name="segmento" value={form.segmento} onChange={set("segmento")} required>
              <option value="" disabled>Escolha…</option>
              {PROSPECT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="uf">Estado</Label>
            <Select id="uf" name="uf" value={form.uf} onChange={set("uf")} required>
              <option value="" disabled>UF</option>
              {UFS.map(([u, n]) => <option key={u} value={u}>{u} · {n}</option>)}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cidade">Cidade</Label>
            <Input id="cidade" name="cidade" value={form.cidade} onChange={set("cidade")} placeholder="Ex.: Curitiba (vazio = estado todo)" maxLength={60} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="q">Nome contém (opcional)</Label>
            <Input id="q" name="q" value={form.q} onChange={set("q")} placeholder="Ex.: distribuidora" maxLength={60} />
          </div>
          <Button type="submit" loading={pending} disabled={pending}>{pending ? "Buscando…" : "Buscar empresas"}</Button>
        </form>
        <p className="border-t border-border px-4 py-2.5 text-[12px] leading-relaxed text-muted">
          Fonte: OpenStreetMap (dados públicos que o próprio estabelecimento publicou no mapa). A cobertura varia por cidade.
          Use só para contato comercial, envie poucas mensagens por dia e respeite quem pedir para não receber mais.
        </p>
      </Card>

      {!searched && <Card><EmptyState title="Escolha um segmento e um estado" description="Dica: com a cidade preenchida a busca é mais rápida e traz resultados mais completos." /></Card>}
      {pending && (
        <Card><EmptyState title={`Buscando empresas… ${seconds}s`} description="Consultando os servidores de mapas. Pode levar até 1 minuto; não feche a página." /></Card>
      )}
      {!pending && result && !result.ok && (
        <Card>
          <EmptyState title="Não deu para buscar agora" description={result.error} action={<Button variant="outline" size="sm" onClick={() => searched && search(searched)}>Tentar de novo</Button>} />
          {result.details.length > 0 && <p className="border-t border-border px-4 py-2.5 text-[11.5px] text-subtle">Detalhes: {result.details.join(" · ")}</p>}
        </Card>
      )}
      {!pending && result?.ok && searched && (
        <ProspectResults
          items={result.items}
          defaultMessage={isAccountant ? messages.contador : messages.empresa}
          storageKey={isAccountant ? "contador" : "empresa"}
          fileName={`prospeccao-${searched.segmento}-${searched.uf}${city ? `-${city}` : ""}`}
        />
      )}
    </>
  );
}
