"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Download, ExternalLink, Globe, Mail, MessageCircle, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { fillTemplate, formatPhone, toCsv, whatsappLink, type Prospect } from "@/lib/prospecting";
import { cn } from "@/lib/utils/cn";

const KIND: Record<NonNullable<Prospect["phoneKind"]>, [string, "green" | "pink" | "neutral"]> = {
  whatsapp: ["WhatsApp informado", "green"],
  celular: ["Celular", "pink"],
  fixo: ["Fixo", "neutral"],
};

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* navegador sem armazenamento: só não lembra */
  }
}

export function ProspectResults({ items, defaultMessage, fileName, storageKey }: { items: Prospect[]; defaultMessage: string; fileName: string; storageKey: string }) {
  const msgKey = `nexora:prospeccao:msg:${storageKey}`;
  const [template, setTemplate] = useState(defaultMessage);
  const [onlyPhone, setOnlyPhone] = useState(true);
  const [hideChains, setHideChains] = useState(true);
  const [hideContacted, setHideContacted] = useState(false);
  const [contacted, setContacted] = useState<Record<string, string>>({});

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preferências do navegador só existem no cliente
    setTemplate(load(msgKey, defaultMessage));
    setContacted(load("nexora:prospeccao:contatados", {}));
  }, [msgKey, defaultMessage]);

  const updateTemplate = (v: string) => { setTemplate(v); save(msgKey, v); };
  const toggleContacted = (id: string) => {
    setContacted((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id]; else next[id] = new Date().toISOString().slice(0, 10);
      save("nexora:prospeccao:contatados", next);
      return next;
    });
  };

  const visible = useMemo(() => items.filter((p) =>
    (!onlyPhone || p.phone) && (!hideChains || !p.isChain) && (!hideContacted || !contacted[p.id])), [items, onlyPhone, hideChains, hideContacted, contacted]);

  const download = () => {
    const blob = new Blob([toCsv(visible, (p) => fillTemplate(template, p))], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${fileName.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9-]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const withPhone = items.filter((p) => p.phone).length;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px] lg:items-start">
      <Card className="order-2 lg:order-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3">
          <span className="text-[13.5px] font-semibold">{visible.length} de {items.length} empresas</span>
          <span className="text-[12.5px] text-muted">{withPhone} com telefone</span>
          <div className="ml-auto flex flex-wrap items-center gap-3 text-[12.5px]">
            <label className="flex items-center gap-1.5"><Checkbox checked={onlyPhone} onChange={(e) => setOnlyPhone(e.target.checked)} /> Só com telefone</label>
            <label className="flex items-center gap-1.5"><Checkbox checked={hideChains} onChange={(e) => setHideChains(e.target.checked)} /> Esconder redes</label>
            <label className="flex items-center gap-1.5"><Checkbox checked={hideContacted} onChange={(e) => setHideContacted(e.target.checked)} /> Esconder já contatados</label>
            <Button size="sm" variant="outline" onClick={download} disabled={!visible.length}><Download className="size-4" /> Baixar planilha (CSV)</Button>
          </div>
        </div>
        {visible.length ? (
          <ul className="divide-y divide-border">
            {visible.map((p) => {
              const done = contacted[p.id];
              return (
                <li key={p.id} className={cn("flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center", done && "opacity-60")}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13.5px] font-semibold">{p.name}</span>
                      {p.phoneKind && <Badge tone={KIND[p.phoneKind][1]}>{KIND[p.phoneKind][0]}</Badge>}
                      {p.isChain && <Badge>Rede/franquia</Badge>}
                      {done && <Badge tone="green" dot>Contatado em {done.split("-").reverse().join("/")}</Badge>}
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      {[p.address, p.city].filter(Boolean).join(" · ") || p.category}
                      {p.phone && <> · <span className="text-foreground">{formatPhone(p.phone)}</span></>}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-3 text-[12px]">
                      {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-primary-ink hover:underline"><Globe className="size-3.5" /> Site</a>}
                      {p.instagram && <a href={p.instagram} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-primary-ink hover:underline"><ExternalLink className="size-3.5" /> Instagram</a>}
                      {p.email && <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1 text-primary-ink hover:underline"><Mail className="size-3.5" /> {p.email}</a>}
                      <a href={p.osmUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted hover:underline">Fonte no mapa</a>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {p.phone && (
                      <Button asChild size="sm">
                        <a href={whatsappLink(p.phone, fillTemplate(template, p))} target="_blank" rel="noopener noreferrer" onClick={() => { if (!done) toggleContacted(p.id); }}>
                          <MessageCircle className="size-4" /> WhatsApp
                        </a>
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => toggleContacted(p.id)} aria-label={done ? "Desmarcar contatado" : "Marcar como contatado"} title={done ? "Desmarcar" : "Marcar como contatado"}>
                      <Check className="size-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Nenhuma empresa com esses filtros" description={items.length ? "Desmarque os filtros acima para ver todas." : "O mapa ainda não tem empresas desse segmento aqui. Tente outra cidade, o estado inteiro ou outro segmento."} />
        )}
      </Card>

      <Card className="order-1 p-4 lg:sticky lg:top-20 lg:order-2">
        <Label htmlFor="modelo">Mensagem modelo</Label>
        <Textarea id="modelo" className="mt-1.5 min-h-44 text-[13px]" value={template} onChange={(e) => updateTemplate(e.target.value)} maxLength={1000} />
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          <code>{"{empresa}"}</code> e <code>{"{cidade}"}</code> são trocados em cada conversa. O botão abre o WhatsApp com o texto pronto: você revisa e envia um por vez.
          Ao abrir, a empresa fica marcada como contatada (só neste navegador).
        </p>
        <Button size="sm" variant="ghost" className="mt-2" onClick={() => updateTemplate(defaultMessage)}><RotateCcw className="size-4" /> Voltar ao texto padrão</Button>
      </Card>
    </div>
  );
}
