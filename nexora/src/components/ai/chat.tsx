"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, History, MessageSquarePlus, Sparkles, Trash2, AlertTriangle, KeyRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Markdown } from "./markdown";
import { deleteConversation } from "@/app/app/ia/actions";
import { TOOL_LABELS } from "@/lib/ai/labels";
import { cn } from "@/lib/utils/cn";
import { relativeTime } from "@/lib/utils/format";

export type ChatMessage = { id: string; role: "user" | "assistant"; content: string; tools_used: string[]; created_at: string; error?: boolean };

const SUGGESTIONS = [
  "Quanto faturei neste mês?",
  "Quais clientes estão devendo?",
  "Qual produto vendeu mais?",
  "Quais despesas aumentaram?",
  "Quais pedidos estão atrasados?",
];

export function AiChat({
  conversations, activeId, initialMessages, configured, blockedReason, usage, firstName,
}: {
  conversations: { id: string; title: string; updated_at: string }[];
  activeId: string | null;
  initialMessages: ChatMessage[];
  configured: boolean;
  blockedReason: string | null;
  usage: { used: number; limit: number };
  firstName: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [convId, setConvId] = useState<string | null>(activeId);
  const [used, setUsed] = useState(usage.used);
  const [historyOpen, setHistoryOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const seq = useRef(0);
  const nextId = (p: string) => `${p}-${++seq.current}`;

  const limitReached = usage.limit > 0 && used >= usage.limit;
  const disabled = !configured || Boolean(blockedReason) || limitReached;

  useEffect(() => {
    if (!messages.length && !pending) return;
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || pending || disabled) return;
    setInput("");
    setPending(true);
    const tempId = nextId("tmp");
    setMessages((m) => [...m, { id: tempId, role: "user", content: question, tools_used: [], created_at: new Date().toISOString() }]);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: convId ?? undefined, message: question }),
      });
      const data = await res.json().catch(() => ({ error: "Resposta inválida do servidor." }));
      if (!res.ok || !data.ok) {
        setMessages((m) => [...m, { id: nextId("err"), role: "assistant", content: data.error ?? "Não foi possível responder agora.", tools_used: [], created_at: new Date().toISOString(), error: true }]);
        if (data.conversationId && !convId) setConvId(data.conversationId);
        return;
      }
      setMessages((m) => [...m, data.message]);
      setUsed(data.usage.used);
      if (!convId) {
        setConvId(data.conversationId);
        router.replace(`/app/ia?c=${data.conversationId}`, { scroll: false });
      }
      router.refresh();
    } catch {
      setMessages((m) => [...m, { id: nextId("err"), role: "assistant", content: "Falha de conexão. Verifique sua internet e tente novamente.", tools_used: [], created_at: new Date().toISOString(), error: true }]);
    } finally {
      setPending(false);
      textarea.current?.focus();
    }
  }

  const pct = usage.limit > 0 ? Math.min(100, (used / usage.limit) * 100) : 100;

  const historyList = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 p-3">
        <Button asChild variant="outline" size="sm" className="flex-1">
          <Link href="/app/ia" onClick={() => setHistoryOpen(false)}><MessageSquarePlus /> Nova conversa</Link>
        </Button>
        <button className="rounded-md p-1.5 text-muted hover:bg-surface-2 lg:hidden" onClick={() => setHistoryOpen(false)} aria-label="Fechar histórico"><X className="size-4" /></button>
      </div>
      <p className="px-4 pb-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-subtle">Histórico</p>
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3 scrollbar-thin">
        {conversations.length === 0 && <li className="px-2 py-6 text-center text-[12.5px] text-muted">Suas conversas aparecem aqui.</li>}
        {conversations.map((c) => (
          <li key={c.id} className="group relative">
            <Link
              href={`/app/ia?c=${c.id}`}
              onClick={() => setHistoryOpen(false)}
              className={cn("block rounded-md px-2.5 py-2 pr-8 hover:bg-surface-2", c.id === convId && "bg-ai-soft")}
              aria-current={c.id === convId ? "page" : undefined}
            >
              <span className={cn("block truncate text-[13px]", c.id === convId ? "font-medium text-ai-ink" : "text-foreground")}>{c.title}</span>
              <span className="block text-[11.5px] text-subtle">{relativeTime(c.updated_at)}</span>
            </Link>
            <form action={deleteConversation} className="absolute right-1 top-1/2 -translate-y-1/2">
              <input type="hidden" name="id" value={c.id} />
              <button className="rounded p-1.5 text-subtle opacity-0 hover:bg-surface-3 hover:text-danger focus:opacity-100 group-hover:opacity-100" aria-label={`Excluir conversa ${c.title}`}>
                <Trash2 className="size-3.5" />
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-56px)] lg:-mx-8 lg:-my-8">
      {/* Histórico (desktop) */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block">{historyList}</aside>

      {/* Histórico (mobile) */}
      {historyOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-black/40" onClick={() => setHistoryOpen(false)} aria-label="Fechar" />
          <aside className="absolute inset-y-0 left-0 w-72 bg-surface shadow-float">{historyList}</aside>
        </div>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-4 py-3 lg:px-6">
          <button className="rounded-md p-1.5 text-muted hover:bg-surface-2 lg:hidden" onClick={() => setHistoryOpen(true)} aria-label="Abrir histórico"><History className="size-4" /></button>
          <span className="grid size-8 place-items-center rounded-lg bg-ai text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"><Sparkles className="size-4" /></span>
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold tracking-[-0.01em]">NEXORA AI</h1>
            <p className="truncate text-[12px] text-muted">Respostas com os dados da sua empresa · somente leitura</p>
          </div>
          <div className="ml-auto hidden w-48 sm:block" title={`${used} de ${usage.limit} consultas usadas este mês`}>
            <div className="flex justify-between text-[11.5px] text-muted"><span>Consultas no mês</span><span className="tabular">{used}/{usage.limit}</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={usage.limit} aria-label="Uso mensal do NEXORA AI">
              <div className={cn("h-full rounded-full", pct >= 90 ? "bg-yellow" : "bg-ai")} style={{ width: `${pct}%` }} />
            </div>
          </div>
        </header>

        <div ref={scroller} className="flex-1 overflow-y-auto scrollbar-thin" aria-live="polite">
          <div className="mx-auto w-full max-w-3xl px-4 py-6 lg:px-6">
            {!configured && (
              <Notice icon={<KeyRound className="size-4" />} title="IA pendente de configuração">
                A chave da Anthropic (<code className="font-mono text-[12px]">ANTHROPIC_API_KEY</code>) ainda não foi definida no servidor. Assim que for configurada, o NEXORA AI passa a responder com os dados reais da sua empresa.
              </Notice>
            )}
            {configured && (blockedReason || limitReached) && (
              <Notice icon={<AlertTriangle className="size-4" />} title="Consultas indisponíveis">
                {blockedReason ?? `Você atingiu o limite de ${usage.limit} consultas deste mês.`}{" "}
                <Link href="/app/configuracoes/assinatura" className="font-medium underline underline-offset-2">Ver planos</Link>
              </Notice>
            )}

            {messages.length === 0 ? (
              <div className="pt-6 text-center sm:pt-14">
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-ai-soft text-ai-ink"><Sparkles className="size-6" /></span>
                <h2 className="mt-5 text-[22px] font-semibold tracking-[-0.02em]">{firstName ? `Olá, ${firstName}.` : "Olá."} O que você quer saber hoje?</h2>
                <p className="mx-auto mt-2 max-w-md text-[13.5px] text-muted">Pergunte sobre faturamento, inadimplência, vendas, despesas, estoque ou funil. Eu consulto os dados da sua empresa e respondo em segundos.</p>
                <div className="mt-8 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      disabled={disabled || pending}
                      onClick={() => send(s)}
                      className="rounded-full border border-border bg-surface px-3.5 py-2 text-[13px] text-foreground transition-colors hover:border-ai/40 hover:bg-ai-soft hover:text-ai-ink disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="space-y-6">
                {messages.map((m) => (
                  <li key={m.id} className={cn("flex gap-3", m.role === "user" && "justify-end")}>
                    {m.role === "assistant" && (
                      <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg", m.error ? "bg-danger-soft text-danger" : "bg-ai text-white")}>
                        {m.error ? <AlertTriangle className="size-3.5" /> : <Sparkles className="size-3.5" />}
                      </span>
                    )}
                    <div className={cn("min-w-0", m.role === "user" ? "max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-[14px] text-background" : "flex-1")}>
                      {m.role === "user" ? (
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                      ) : m.error ? (
                        <p className="text-[14px] text-danger">{m.content}</p>
                      ) : (
                        <>
                          <Markdown text={m.content} />
                          {m.tools_used?.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <span className="text-[11.5px] text-subtle">Fontes consultadas:</span>
                              {m.tools_used.map((t) => (
                                <span key={t} className="rounded-full bg-ai-soft px-2 py-0.5 text-[11.5px] font-medium text-ai-ink">{TOOL_LABELS[t] ?? t}</span>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                ))}
                {pending && (
                  <li className="flex gap-3" aria-label="Consultando dados">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-ai text-white"><Sparkles className="size-3.5 animate-pulse" /></span>
                    <div className="flex items-center gap-2 pt-1 text-[13.5px] text-muted">
                      Consultando os dados da empresa
                      <span className="flex gap-1">
                        {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-ai" style={{ animationDelay: `${i * 120}ms` }} />)}
                      </span>
                    </div>
                  </li>
                )}
              </ol>
            )}
          </div>
        </div>

        <div className="border-t border-border bg-background px-4 py-3 lg:px-6">
          <form
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border border-border-strong bg-surface p-2 shadow-card focus-within:border-ai focus-within:ring-[3px] focus-within:ring-ai/15"
            onSubmit={(e) => { e.preventDefault(); void send(input); }}
          >
            <label htmlFor="ai-input" className="sr-only">Pergunta para o NEXORA AI</label>
            <textarea
              id="ai-input"
              ref={textarea}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
              rows={1}
              maxLength={2000}
              disabled={disabled}
              placeholder={disabled ? "NEXORA AI indisponível no momento" : "Pergunte sobre vendas, financeiro, estoque…"}
              className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-[14px] outline-none placeholder:text-subtle disabled:cursor-not-allowed"
            />
            <Button type="submit" variant="ai" size="icon" disabled={disabled || !input.trim()} loading={pending} aria-label="Enviar pergunta">
              {!pending && <ArrowUp />}
            </Button>
          </form>
          <p className="mx-auto mt-2 max-w-3xl text-center text-[11.5px] text-subtle">A IA pode cometer erros. Confira valores importantes nos relatórios. Ela não executa ações no sistema.</p>
        </div>
      </section>
    </div>
  );
}

function Notice({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 flex gap-3 rounded-xl border border-[#ffe500]/50 bg-warning-soft p-4 text-[13px] text-warning-ink" role="status">
      <span className="mt-0.5">{icon}</span>
      <div><p className="font-semibold">{title}</p><p className="mt-0.5 leading-relaxed">{children}</p></div>
    </div>
  );
}
