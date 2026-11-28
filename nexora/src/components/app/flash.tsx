"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { toast } from "sonner";

const OK: Record<string, string> = {
  created: "Registro criado com sucesso.",
  updated: "Alterações salvas.",
  deleted: "Registro excluído.",
  done: "Operação concluída.",
};

/** Converte ?ok= / ?erro= em toasts e limpa a URL. */
export function Flash() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    const ok = params.get("ok");
    const err = params.get("erro");
    if (!ok && !err) return;
    if (ok) toast.success(OK[ok] ?? "Concluído.");
    if (err) toast.error(err === "permissao" ? "Você não tem permissão para acessar essa área." : err);
    const next = new URLSearchParams(params);
    next.delete("ok");
    next.delete("erro");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  }, [params, router, pathname]);
  return null;
}
