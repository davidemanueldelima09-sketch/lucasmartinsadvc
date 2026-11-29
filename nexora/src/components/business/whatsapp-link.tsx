import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Normaliza telefone brasileiro para o formato do wa.me (55 + DDD + número).
 * Retorna null quando o número não é plausível.
 */
export function toWhatsappNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) return null;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99) return null;
  if (d.length === 11 && d[2] !== "9") return null;
  return `55${d}`;
}

export function whatsappUrl(phone: string | null | undefined, message?: string) {
  const n = toWhatsappNumber(phone);
  if (!n) return null;
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function WhatsappButton({ phone, message, label = "WhatsApp", size = "sm" }: { phone: string | null | undefined; message?: string; label?: string; size?: "sm" | "icon-sm" }) {
  const href = whatsappUrl(phone, message);
  if (!href) return null;
  return (
    <Button asChild variant="outline" size={size}>
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={size === "icon-sm" ? `Enviar WhatsApp` : undefined}>
        <MessageCircle className="!text-[#25a35a]" />
        {size !== "icon-sm" && label}
      </a>
    </Button>
  );
}
