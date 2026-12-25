"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";

const KEY = "nx_cookie_notice";

const noop = () => () => {};
function alreadySeen() {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; /* armazenamento bloqueado */ }
}

/**
 * Aviso de cookies: o site usa apenas cookies essenciais (sem rastreamento), então é informativo.
 * Faixa fina no fluxo da página, acima do cabeçalho: empurra o conteúdo em vez de cobrir os botões.
 */
export function CookieNotice() {
  const seen = useSyncExternalStore(noop, alreadySeen, () => true);
  const [closed, setClosed] = useState(false);
  if (seen || closed) return null;
  const close = () => { setClosed(true); try { localStorage.setItem(KEY, "1"); } catch { /* ignora */ } };
  return (
    <div role="region" aria-label="Aviso de cookies" className="border-b border-navy/12 bg-white text-navy">
      <div className="mx-auto flex h-10 max-w-[1240px] items-center gap-2 px-4 text-[12px] sm:px-6 sm:text-[13px]">
        <Cookie className="size-4 shrink-0 text-[#ff168d] max-sm:hidden" aria-hidden />
        <p className="min-w-0 truncate text-navy/80">
          <span className="sm:hidden">Só cookies essenciais.</span>
          <span className="max-sm:hidden">Usamos apenas cookies essenciais, sem rastreamento nem publicidade.</span>{" "}
          <Link href="/privacidade#cookies" className="font-medium text-primary-ink underline">Saiba mais</Link>
        </p>
        <button type="button" onClick={close} className="ml-auto h-8 shrink-0 rounded-full border border-navy/20 px-3.5 font-medium text-navy hover:bg-[#f3faff]">Entendi</button>
      </div>
    </div>
  );
}
