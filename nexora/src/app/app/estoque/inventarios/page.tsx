import { ResourceListPage, type SearchParams } from "@/components/resource/pages";

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <ResourceListPage resourceKey="estoque/inventarios" searchParams={searchParams} />;
}
