import { requireSuperadmin } from "@/lib/auth/superadmin";
import { PageHeader } from "@/components/app/page-header";
import { ProspectSearch } from "./search";

export const metadata = { title: "Prospecção" };
// a busca (server action) roda nesta rota; o limite interno é 50 s
export const maxDuration = 60;

type Params = { uf?: string; cidade?: string; segmento?: string; q?: string };

export default async function Prospeccao({ searchParams }: { searchParams: Promise<Params> }) {
  const admin = await requireSuperadmin();
  const p = await searchParams;
  const firstName = (admin.name || "").split(" ")[0] || "[seu nome]";
  return (
    <>
      <PageHeader
        title="Prospecção"
        description="Encontre empresas por segmento em qualquer cidade do Brasil e abra a conversa no WhatsApp com a mensagem pronta, uma por vez."
      />
      <ProspectSearch
        initial={{ uf: p.uf ?? "", cidade: p.cidade ?? "", segmento: p.segmento ?? "", q: p.q ?? "" }}
        messages={{
          empresa: `Olá, tudo bem? Sou o ${firstName}, do NEXORA. Vi a {empresa} aqui em {cidade} e queria te apresentar nosso sistema de gestão para pequenas empresas: vendas, estoque e financeiro num lugar só. Dá para testar grátis, sem cartão. Posso te mandar o link?`,
          contador: `Oi, tudo bem? Sou o ${firstName}, do NEXORA, um sistema de gestão para pequenas empresas (vendas, estoque e financeiro). Vi o escritório {empresa} em {cidade}. Temos um programa para contadores: 20% recorrente sobre cada pagamento dos clientes que vocês indicarem, enquanto a assinatura estiver ativa. Posso te mandar como funciona?`,
        }}
      />
    </>
  );
}
