"use client";

import { startTransition, useActionState, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Icon } from "@/components/app/icon";
import { createOrganization, type OnboardingState } from "@/lib/actions/onboarding";
import { slugify } from "@/lib/utils/slug";
import { cn } from "@/lib/utils/cn";

const schema = z.object({
  name: z.string().trim().min(2, "Informe o nome da empresa"),
  slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, "Use letras minúsculas, números e hífen"),
  document: z.string().optional(),
  segment: z.string().min(2, "Escolha o tipo do seu negócio"),
  niche: z.string().optional(),
});

export type NicheOption = { slug: string; name: string; group: string; segment: string; icon: string };
type Values = z.infer<typeof schema>;

export function CompanyForm({ segments, niches, groups, needsTerms, documentRequired }: { segments: { code: string; name: string; description: string; icon: string }[]; niches: NicheOption[]; groups: Record<string, string>; needsTerms?: boolean; documentRequired?: boolean }) {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(createOrganization, {});
  const [slugTouched, setSlugTouched] = useState(false);
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "nexora.app";
  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { segment: "", niche: "" } });
  const segment = useWatch({ control, name: "segment" });
  const niche = useWatch({ control, name: "niche" });
  const [other, setOther] = useState(false);
  const pickNiche = (n: NicheOption) => { setValue("niche", n.slug); setValue("segment", n.segment, { shouldValidate: true }); setOther(false); };
  const [accept, setAccept] = useState(false);

  const submit = (v: Values) => {
    const fd = new FormData();
    Object.entries(v).forEach(([k, val]) => fd.set(k, val ?? ""));
    if (accept) fd.set("accept", "on");
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="mt-10 space-y-8" noValidate>
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nome da empresa" htmlFor="name" required error={errors.name?.message ?? state.fields?.name} className="sm:col-span-2">
            <Input
              id="name"
              className="h-10"
              autoFocus
              {...register("name", { onChange: (e) => { if (!slugTouched) setValue("slug", slugify(e.target.value)); } })}
            />
          </Field>
          <Field label="Endereço de acesso" htmlFor="slug" required error={errors.slug?.message ?? state.fields?.slug} hint="Seu painel ficará disponível neste subdomínio.">
            <div className="flex h-10 items-center overflow-hidden rounded-md border border-border-strong bg-surface focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/15">
              <input id="slug" className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" {...register("slug", { onChange: () => setSlugTouched(true) })} />
              <span className="border-l border-border bg-surface-2 px-3 text-[13px] leading-10 text-muted">.{root}</span>
            </div>
          </Field>
          <Field label={documentRequired ? "CNPJ ou CPF" : "CNPJ ou CPF (opcional)"} htmlFor="document" required={documentRequired} error={state.fields?.document} hint={documentRequired ? "Usado na cobrança e na nota." : undefined}>
            <Input id="document" className="h-10" inputMode="numeric" placeholder="Somente números" {...register("document")} />
          </Field>
        </div>
      </section>

      <section>
        <h2 className="text-[15px] font-semibold">Qual é o seu negócio?</h2>
        <p className="mt-1 text-[13px] text-muted">O painel, os atalhos e os nomes das telas se adaptam ao seu tipo de negócio. Você pode mudar depois.</p>
        <div className="mt-4 space-y-4">
          {Object.entries(groups).map(([g, label]) => {
            const items = niches.filter((n) => n.group === g);
            if (!items.length) return null;
            return (
              <div key={g}>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">{label}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
                  {items.map((n) => {
                    const active = niche === n.slug;
                    return (
                      <button
                        type="button"
                        key={n.slug}
                        role="radio"
                        aria-checked={active}
                        onClick={() => pickNiche(n)}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all hover:border-border-strong",
                          active ? "border-primary bg-primary text-white" : "border-border bg-background",
                        )}
                      >
                        <Icon name={n.icon} className="size-4" />
                        {n.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => { setOther(true); setValue("niche", ""); setValue("segment", "", { shouldValidate: false }); }}
            className={cn("text-[13px] font-medium underline underline-offset-4", other ? "text-primary" : "text-muted hover:text-foreground")}
          >
            Meu negócio não está na lista
          </button>
        </div>
        {other && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Segmento">
          {segments.map((s) => {
            const active = segment === s.code;
            return (
              <button
                type="button"
                key={s.code}
                role="radio"
                aria-checked={active}
                onClick={() => setValue("segment", s.code, { shouldValidate: true })}
                className={cn(
                  "flex items-start gap-3 rounded-xl border bg-background p-4 text-left transition-all hover:border-border-strong",
                  active ? "border-primary ring-[3px] ring-primary/15" : "border-border",
                )}
              >
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", active ? "bg-primary text-white" : "bg-surface-2 text-foreground")}>
                  <Icon name={s.icon} className="size-[18px]" />
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold">{s.name}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{s.description}</span>
                </span>
              </button>
            );
          })}
        </div>
        )}
        {errors.segment && <p className="mt-2 text-xs text-danger">{errors.segment.message}</p>}
      </section>

      {needsTerms && (
        <label className="flex items-start gap-2.5 text-[13px] text-muted">
          <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 size-4 accent-[#ff168d]" />
          <span>Li e aceito os <a href="/termos" target="_blank" className="text-foreground underline">Termos de uso</a> e a <a href="/privacidade" target="_blank" className="text-foreground underline">Política de privacidade</a>, e declaro ter 18 anos ou mais.</span>
        </label>
      )}
      {state.error && <p className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger" role="alert">{state.error}</p>}
      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={pending}>Continuar</Button>
      </div>
    </form>
  );
}
