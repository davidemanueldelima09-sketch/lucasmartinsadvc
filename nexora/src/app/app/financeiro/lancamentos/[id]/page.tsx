import { ResourceEditPage } from "@/components/resource/pages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceEditPage resourceKey="financeiro/lancamentos" id={id} />;
}
