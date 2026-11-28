import { ResourceNewPage } from "@/components/resource/pages";

export default async function Page({ params }: { params: Promise<{ section: string; resource: string }> }) {
  const { section, resource } = await params;
  return <ResourceNewPage resourceKey={`${section}/${resource}`} />;
}
