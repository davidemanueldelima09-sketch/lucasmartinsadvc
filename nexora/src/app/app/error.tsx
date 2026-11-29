"use client";
import { ErrorState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function Error({ reset, error }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorState
      title="Algo deu errado nesta página"
      description={`Nossa equipe foi notificada.${error.digest ? ` Código: ${error.digest}` : ""}`}
      action={<Button variant="outline" onClick={reset}>Tentar novamente</Button>}
    />
  );
}
