import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return <EmptyState icon={<SearchX />} title="Registro não encontrado" description="Ele pode ter sido excluído ou pertencer a outra empresa." action={<Button asChild variant="outline"><Link href="/app">Voltar ao painel</Link></Button>} />;
}
