import { ResourceListPage, type SearchParams } from "@/components/resource/pages";

export default async function Page({ params, searchParams }: { params: Promise<{ section: string; resource: string }>; searchParams: SearchParams }) {
  const { section, resource } = await params;
  return <ResourceListPage resourceKey={`${section}/${resource}`} searchParams={searchParams} />;
}
