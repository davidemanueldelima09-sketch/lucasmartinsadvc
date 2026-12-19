import { MessageCircle } from "lucide-react";
import { CopyButton } from "@/components/app/copy-button";
import { Button } from "@/components/ui/button";

/** Link de indicação com copiar e compartilhar no WhatsApp (o próprio usuário escolhe para quem enviar). */
export function ShareLink({ link, message }: { link: string; message: string }) {
  return (
    <div className="space-y-3">
      <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2.5">
        <code className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-foreground">{link}</code>
        <CopyButton value={link} />
      </div>
      <Button asChild variant="outline" size="sm">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${message} ${link}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle /> Compartilhar no WhatsApp</a>
      </Button>
    </div>
  );
}
