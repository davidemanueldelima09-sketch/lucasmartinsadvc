import { notFound, redirect } from "next/navigation";
import { requireOrg } from "@/lib/auth/context";
import { getResource } from "@/lib/resources/registry";
import { localizeCustomer, personalizeCustomerForm, vocabFor } from "@/lib/niches";
import { newRecordDefaults } from "@/lib/resources/defaults";
import { fieldsForModules } from "@/lib/resources/schema";
import { getRecord, relationOptions, type ListParams } from "@/lib/resources/data";
import { canQuickCreateCustomer } from "@/lib/customers/quick-create";
import { deleteResource } from "@/lib/resources/actions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { ResourceList } from "./resource-list";
import { ResourceForm } from "./resource-form";
import { ConfirmButton } from "./delete-button";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function flatParams(sp: SearchParams): Promise<ListParams> {
  const raw = await sp;
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as ListParams;
}

async function load(key: string) {
  const raw = getResource(key);
  if (!raw) notFound();
  const ctx = await requireOrg();
  const localized = personalizeCustomerForm(localizeCustomer(raw, ctx.org.niche), ctx.org.niche);
  const def = { ...localized, fields: fieldsForModules(localized.fields, ctx.modules) };
  if (!ctx.modules.has(def.module)) redirect(`/app/configuracoes/modulos?ativar=${def.module}`);
  if (!ctx.permissions.has(`${def.area}.read`)) redirect("/app?erro=permissao");
  return { def, ctx };
}

export async function ResourceListPage({ resourceKey, searchParams, headerExtra, rowAction }: { resourceKey: string; searchParams: SearchParams; headerExtra?: React.ReactNode; rowAction?: (row: Record<string, unknown>) => React.ReactNode }) {
  const { def, ctx } = await load(resourceKey);
  return <ResourceList def={def} ctx={ctx} params={await flatParams(searchParams)} headerExtra={headerExtra} rowAction={rowAction} />;
}

export async function ResourceNewPage({ resourceKey }: { resourceKey: string }) {
  const { def, ctx } = await load(resourceKey);
  if (!ctx.permissions.has(`${def.area}.write`)) redirect(`${def.basePath}?erro=permissao`);
  const options = await relationOptions(def.fields, ctx);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={`${def.feminine ? "Nova" : "Novo"} ${def.singular}`}
        breadcrumbs={[{ label: def.title, href: def.basePath }, { label: def.feminine ? "Nova" : "Novo" }]}
      />
      <Card><CardBody className="pt-5">
        <ResourceForm resourceKey={def.key} fields={def.fields} record={newRecordDefaults(def.fields, options)} relationOptions={options} cancelHref={def.basePath} quickCustomer={canQuickCreateCustomer(ctx.permissions, ctx.modules)} customerTerm={vocabFor(ctx.org.niche).customer.toLowerCase()} />
      </CardBody></Card>
    </div>
  );
}

export async function ResourceEditPage({ resourceKey, id, children }: { resourceKey: string; id: string; children?: React.ReactNode }) {
  const { def, ctx } = await load(resourceKey);
  const record = await getRecord(def, ctx, id);
  if (!record) notFound();
  const canWrite = ctx.permissions.has(`${def.area}.write`);
  const canDelete = ctx.permissions.has(`${def.area}.delete`);
  const options = await relationOptions(def.fields, ctx);
  const title = String(record.name ?? record.title ?? record.description ?? `${def.singular}`);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={title}
        breadcrumbs={[{ label: def.title, href: def.basePath }, { label: "Editar" }]}
        actions={canDelete ? <ConfirmButton action={deleteResource} hidden={{ _resource: def.key, _id: id }} /> : undefined}
      />
      <Card><CardBody className="pt-5">
        {canWrite ? (
          <ResourceForm resourceKey={def.key} fields={def.fields} record={record} relationOptions={options} cancelHref={def.basePath} quickCustomer={canQuickCreateCustomer(ctx.permissions, ctx.modules)} customerTerm={vocabFor(ctx.org.niche).customer.toLowerCase()} />
        ) : (
          <p className="text-sm text-muted">Você tem acesso somente de leitura a este cadastro.</p>
        )}
      </CardBody></Card>
      {children}
    </div>
  );
}
