import { ResourceEditPage } from "@/components/resource/pages";

export default async function Page({ params }: { params: Promise<{ section: string; resource: string; id: string }> }) {
  const { section, resource, id } = await params;
  return <ResourceEditPage resourceKey={`${section}/${resource}`} id={id} />;
}
