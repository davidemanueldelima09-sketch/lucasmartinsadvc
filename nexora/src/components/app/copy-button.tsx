"use client";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ value, label = "Copiar" }: { value: string; label?: string }) {
  return (
    <Button type="button" size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(value); toast.success("Link copiado."); }}>
      <Copy /> {label}
    </Button>
  );
}
