"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/auth/context";
import { friendlyDbError } from "@/lib/errors";
import { getResource } from "./registry";
import { buildSchema, fieldsForModules, flattenErrors, formDataToObject } from "./schema";

export type FormState = { ok: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, unknown> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveResource(_prev: FormState, fd: FormData): Promise<FormState> {
  const def = getResource(String(fd.get("_resource") ?? ""));
  if (!def) return { ok: false, message: "Recurso inválido." };
  const id = String(fd.get("_id") ?? "");
  if (id && !UUID.test(id)) return { ok: false, message: "Identificador inválido." };

  const ctx = await requireOrg();
  if (!ctx.permissions.has(`${def.area}.write`)) return { ok: false, message: "Você não tem permissão para editar este cadastro." };
  if (!ctx.modules.has(def.module)) return { ok: false, message: "Módulo não está ativo para sua empresa." };

  const fields = fieldsForModules(def.fields, ctx.modules);
  const schema = buildSchema(fields, id ? "update" : "create");
  const raw = formDataToObject(fd, fields.filter((f) => !(id && f.createOnly)));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Revise os campos destacados.", errors: flattenErrors(parsed.error), values: raw };

  let values: Record<string, unknown> = def.transform ? def.transform(parsed.data) : parsed.data;
  // Na criação, campos vazios não são enviados para que os defaults do banco sejam aplicados
  if (!id) values = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== null && v !== undefined));
  const supabase = await createClient();
  // organization_id vem SEMPRE do contexto do servidor, nunca do formulário
  const table = supabase.from(def.table as "customers");
  let newId = id;
  if (id) {
    const { error } = await table
      .update(values as never)
      .eq("id", id)
      .eq("organization_id", ctx.org.id);
    if (error) return { ok: false, message: friendlyDbError(error), values: raw };
  } else {
    const { data, error } = await table
      .insert({ ...values, organization_id: ctx.org.id } as never)
      .select("id")
      .single();
    if (error) return { ok: false, message: friendlyDbError(error), values: raw };
    newId = (data as { id: string }).id;
  }

  revalidatePath(def.basePath);
  if (!id && def.openAfterCreate && def.detailPath) redirect(def.detailPath(newId));
  redirect(`${def.basePath}?ok=${id ? "updated" : "created"}`);
}

export async function deleteResource(fd: FormData): Promise<void> {
  const def = getResource(String(fd.get("_resource") ?? ""));
  const id = String(fd.get("_id") ?? "");
  if (!def || !UUID.test(id)) redirect("/app");
  const ctx = await requireOrg();
  if (!ctx.permissions.has(`${def.area}.delete`)) redirect(`${def.basePath}?erro=${encodeURIComponent("Sem permissão para excluir.")}`);

  const supabase = await createClient();
  const { error } = await supabase
    .from(def.table as "customers")
    .delete()
    .eq("id", id)
    .eq("organization_id", ctx.org.id);
  if (error) redirect(`${def.basePath}?erro=${encodeURIComponent(friendlyDbError(error))}`);
  revalidatePath(def.basePath);
  redirect(`${def.basePath}?ok=deleted`);
}
