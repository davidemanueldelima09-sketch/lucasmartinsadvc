import { notFound } from "next/navigation";
import { ExplainerVideo } from "@/components/studio/explainer-video";

export const metadata = { title: "Estúdio · vídeo" };

export default function VideoStudioPage() {
  if (process.env.NEXORA_STUDIO !== "1") notFound();
  return <ExplainerVideo />;
}
