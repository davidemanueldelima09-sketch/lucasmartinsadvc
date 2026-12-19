"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Cookie } from "lucide-react";

const KEY = "nx_cookie_notice";

/** Aviso de cookies: o site usa apenas cookies essenciais (sem rastreamento), então é informativo. */
export function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let seen = false;
    try { seen = localStorage.getItem(KEY) === "1"; } catch { /* armazenamento bloqueado */ }
    if (!seen) { const t = setTimeout(() => setShow(true), 1200); return () => clearTimeout(t); }
  }, []);
  const close = () => { setShow(false); try { localStorage.setItem(KEY, "1"); } catch { /* ignora */ } };
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="region" aria-label="Aviso de cookies" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-4 left-4 right-4 z-[55] flex max-w-[440px] items-start gap-3 rounded-2xl border border-border bg-white/95 p-4 text-[13.5px] text-navy shadow-[0_24px_60px_-24px_rgba(15,41,66,0.5)] backdrop-blur sm:left-6 sm:right-auto">
          <Cookie className="mt-0.5 size-5 shrink-0 text-[#ff168d]" />
          <p className="leading-relaxed text-navy/80">Usamos apenas <strong className="text-navy">cookies essenciais</strong> para o site e o sistema funcionarem — sem rastreamento ou publicidade. <Link href="/privacidade#cookies" className="font-medium text-primary-ink underline">Saiba mais</Link></p>
          <button type="button" onClick={close} className="shrink-0 rounded-full bg-[#ff168d] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#e60f7d]">Entendi</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
