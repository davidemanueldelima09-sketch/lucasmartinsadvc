import { ResourceListPage, type SearchParams } from "@/components/resource/pages";

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <ResourceListPage resourceKey="vendas/orcamentos" searchParams={searchParams} />;
}
