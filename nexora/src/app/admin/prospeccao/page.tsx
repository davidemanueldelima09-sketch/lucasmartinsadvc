import { requireSuperadmin } from "@/lib/auth/superadmin";
import { rateLimit } from "@/lib/rate-limit";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PROSPECT_CATEGORIES, UFS, validateSearch } from "@/lib/prospecting";
import { searchProspects, type ProspectResult } from "@/lib/prospecting-server";
import { ProspectResults } from "./results";

export const metadata = { title: "Prospecção" };
export const maxDuration = 90;

type Params = { uf?: string; cidade?: string; segmento?: string; q?: string };

export default async function Prospeccao({ searchParams }: { searchParams: Promise<Params> }) {
  const admin = await requireSuperadmin();
  const p = await searchParams;
  const search = validateSearch({ uf: p.uf, city: p.cidade, category: p.segmento, q: p.q });
  const asked = Boolean(p.uf || p.segmento);

  let result: ProspectResult | null = null;
  if (search) {
    result = (await rateLimit(`prospect:${admin.id}`, 30, 600, true))
      ? await searchProspects(search)
      : { ok: false, error: "Muitas buscas seguidas. Espere alguns minutos." };
  }
  const firstName = (admin.name || "").split(" ")[0] || "[seu nome]";

  return (
    <>
      <PageHeader
        title="Prospecção"
        description="Encontre empresas por segmento em qualquer cidade do Brasil e abra a conversa no WhatsApp com a mensagem pronta, uma por vez."
      />
      <Card className="mb-5">
        <form className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.7fr_1fr_1fr_auto] lg:items-end" role="search">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="segmento">Segmento</Label>
            <Select id="segmento" name="segmento" defaultValue={p.segmento ?? ""} required>
              <option value="" disabled>Escolha…</option>
              {PROSPECT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="uf">Estado</Label>
            <Select id="uf" name="uf" defaultValue={p.uf ?? ""} required>
              <option value="" disabled>UF</option>
              {UFS.map(([u, n]) => <option key={u} value={u}>{u} · {n}</option>)}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cidade">Cidade</Label>
            <Input id="cidade" name="cidade" defaultValue={p.cidade ?? ""} placeholder="Ex.: Curitiba (vazio = estado todo)" maxLength={60} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="q">Nome contém (opcional)</Label>
            <Input id="q" name="q" defaultValue={p.q ?? ""} placeholder="Ex.: distribuidora" maxLength={60} />
          </div>
          <Button type="submit">Buscar empresas</Button>
        </form>
        <p className="border-t border-border px-4 py-2.5 text-[12px] leading-relaxed text-muted">
          Fonte: OpenStreetMap (dados públicos que o próprio estabelecimento publicou no mapa). A cobertura varia por cidade.
          Use só para contato comercial, envie poucas mensagens por dia e respeite quem pedir para não receber mais.
        </p>
      </Card>

      {!asked && <Card><EmptyState title="Escolha um segmento e um estado" description="Dica: com a cidade preenchida a busca é mais rápida e traz resultados mais completos." /></Card>}
      {asked && !search && <Card><EmptyState title="Busca inválida" description="Escolha um segmento e um estado da lista." /></Card>}
      {result && !result.ok && <Card><EmptyState title="Não deu para buscar agora" description={result.error} /></Card>}
      {result?.ok && search && (
        <ProspectResults
          items={result.items}
          defaultMessage={search.category === "contabilidade"
            ? `Oi, tudo bem? Sou o ${firstName}, do NEXORA, um sistema de gestão para pequenas empresas (vendas, estoque e financeiro). Vi o escritório {empresa} em {cidade}. Temos um programa para contadores: 20% recorrente sobre cada pagamento dos clientes que vocês indicarem, enquanto a assinatura estiver ativa. Posso te mandar como funciona?`
            : `Olá, tudo bem? Sou o ${firstName}, do NEXORA. Vi a {empresa} aqui em {cidade} e queria te apresentar nosso sistema de gestão para pequenas empresas: vendas, estoque e financeiro num lugar só. Dá para testar grátis, sem cartão. Posso te mandar o link?`}
          storageKey={search.category === "contabilidade" ? "contador" : "empresa"}
          fileName={`prospeccao-${search.category}-${search.uf}${search.city ? `-${search.city}` : ""}`}
        />
      )}
    </>
  );
}
