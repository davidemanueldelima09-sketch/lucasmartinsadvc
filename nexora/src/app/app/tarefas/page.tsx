import { ResourceListPage, type SearchParams } from "@/components/resource/pages";

export const metadata = { title: "Tarefas" };
export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <ResourceListPage resourceKey="app/tarefas" searchParams={searchParams} />;
}
