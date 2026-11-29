import { ResourceListPage, type SearchParams } from "@/components/resource/pages";
import { SettleDialog } from "@/components/business/settle-dialog";
import { requireModule } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Lançamentos" };

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await requireModule("finance", "finance.read");
  const canWrite = ctx.permissions.has("finance.write");
  const { data: accounts } = await (await createClient()).from("financial_accounts").select("id, name").eq("organization_id", ctx.org.id).eq("is_active", true).order("name");
  return (
    <ResourceListPage
      resourceKey="financeiro/lancamentos"
      searchParams={searchParams}
      rowAction={(row) =>
        canWrite && row.status === "pending" ? (
          <SettleDialog id={String(row.id)} label={String(row.description)} amount={Number(row.amount)} type={String(row.type)} accounts={accounts ?? []} returnTo="/app/financeiro/lancamentos" />
        ) : null
      }
    />
  );
}
