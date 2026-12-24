// Money: funding in, spend out (every spend has a receipt), and what is owed
// back. The spend panel used to sit at the bottom of the dashboard; it is a
// place of its own so it can be found.
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { boardBasePath } from "@/lib/ops/types";
import type { OpsExpense, OpsItem } from "@/lib/ops/types";
import { dayLabel } from "@/components/ops/format";
import { Card, CardHeader, EmptyCopy, PageHeading, Row, StatusPill } from "@/components/organisations/ui";
import FinancePanel from "@/components/ops/FinancePanel";

export const dynamic = "force-dynamic";

export default async function MoneyPage() {
  const supabase = await createSupabaseServerClient();
  const today = new Date().toISOString().slice(0, 10);

  const [fundingRes, expensesRes, obligationsRes] = await Promise.all([
    supabase.from("ops_settings").select("value").eq("key", "funding_total_pence").maybeSingle(),
    supabase.from("ops_expenses").select("*").is("deleted_at", null).order("spent_on", { ascending: false }),
    supabase.from("ops_items").select("id,board_id,stage,data,updated_at").eq("board_id", "obligations").is("deleted_at", null),
  ]);

  const fundingPence = Number(fundingRes.data?.value ?? 0) || 0;
  const expenses = (expensesRes.data ?? []) as unknown as OpsExpense[];
  const obligations = ((obligationsRes.data ?? []) as unknown as OpsItem[])
    .filter((o) => typeof o.data?.due_date === "string" && o.stage !== "Complete")
    .sort((a, b) => String(a.data.due_date).localeCompare(String(b.data.due_date)));
  const obligationsHref = `${boardBasePath("obligations") ?? "/ops/investors"}/obligations`;
  const fundingHref = `${boardBasePath("pipeline") ?? "/ops/investors"}/pipeline`;

  return (
    <div className="space-y-8">
      <PageHeading title="Money">Funding received, every spend with its receipt, and what funders expect back</PageHeading>

      <FinancePanel initialFundingPence={fundingPence} initialExpenses={expenses} />

      <Card aria-labelledby="obligations-heading">
        <CardHeader
          id="obligations-heading"
          title="Obligations"
          action={
            <Link href={obligationsHref} className="inline-flex min-h-11 items-center text-[15px] font-semibold underline underline-offset-4">
              Open the board
            </Link>
          }
        />
        <p className="text-sm text-fg2">Missing one risks repayment</p>
        {obligations.length === 0 ? (
          <EmptyCopy icon="check" title="No open obligations" />
        ) : (
          <ul className="mt-2">
            {obligations.slice(0, 8).map((o, idx) => {
              const due = String(o.data.due_date);
              return (
                <li key={o.id}>
                  <Row
                    first={idx === 0}
                    title={String(o.data.obligation ?? "Obligation")}
                    sub={o.stage ?? "No stage"}
                    right={due < today ? <StatusPill tone="pink" label={`Overdue, ${dayLabel(due)}`} /> : dayLabel(due)}
                  />
                </li>
              );
            })}
          </ul>
        )}
        <p className="border-t-[1.5px] border-line pt-4 text-sm text-fg2">
          Grants and investors being chased are on the{" "}
          <Link href={fundingHref} className="font-semibold text-fg1 underline underline-offset-4">
            Funding pipeline
          </Link>{" "}
          board
        </p>
      </Card>
    </div>
  );
}
