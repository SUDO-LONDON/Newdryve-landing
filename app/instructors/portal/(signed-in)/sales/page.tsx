import MonthBar from "@/components/instructor-portal/MonthBar";
import { Card, CardHeader, EmptyCopy, KV, Notice, PageHeading, Row, Stat } from "@/components/organisations/ui";
import { portalRead, requireInstructor } from "@/lib/instructor-portal/api";
import { expensesIn, moneyIn, monthFrom, sum, type Block, type Expense, type Statement } from "@/lib/instructor-portal/money";
import { gbp, londonDateOf, londonToday, shortDate } from "@/lib/organisations/format";

export const dynamic = "force-dynamic";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const month = monthFrom((await searchParams).month, londonToday());
  const [, { statement: s }, { items: blocks }, { items: expenses }] = await Promise.all([
    requireInstructor(),
    portalRead<{ statement: Statement }>(`/v1/admin/statement?month=${month}`),
    portalRead<{ items: Block[] }>("/v1/admin/blocks"),
    portalRead<{ items: Expense[] }>("/v1/admin/expenses"),
  ]);
  const money = moneyIn(s);
  const out = sum(expensesIn(expenses, month));
  const sold = blocks.filter((b) => londonDateOf(b.created_at).slice(0, 7) === month);
  const receipts = s.recorded_receipts;
  const unpriced = (s.hours_sold?.unpriced_blocks ?? 0) + (s.private_lessons?.unpriced_lessons ?? 0);
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:pb-10">
      <PageHeading title="Sales" action={<MonthBar month={month} path="/instructors/portal/sales" />} />
      {money.complete ? null : (
        <Notice tone="amber" icon="alert" className="mb-4">Private lessons or blocks couldn&apos;t be loaded, so these totals are too low. Refresh to try again.</Notice>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat tone="forest" value={gbp(money.total)} label="Money in" />
        <Stat value={gbp(out)} label="Expenses" />
        <Stat tone="mint" value={gbp(money.total - out)} label="Left after expenses" sub="Before tax" />
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Where it came from" />
          <div className="mt-2">
            <KV first label="Card lessons, after card fees" value={gbp(receipts.card_after_fees_refunds_pence)} />
            <KV label="Cash and bank transfer lessons" value={gbp(receipts.cash_and_bank_pence)} />
            {receipts.cancellation_after_fees_refunds_pence ? <KV label="Late cancellations and no-shows" value={gbp(receipts.cancellation_after_fees_refunds_pence)} /> : null}
            <KV label="Private lessons" value={s.private_lessons ? gbp(s.private_lessons.recorded_pence) : "Not loaded"} />
            <KV label="Blocks of hours sold" value={s.hours_sold ? gbp(s.hours_sold.recorded_pence) : "Not loaded"} />
          </div>
          <p className="mt-2 text-sm text-fg2">Blocks bought by card in the app are shown before card fees.</p>
        </Card>
        <Card>
          <CardHeader title="Not in yet" />
          <div className="mt-2">
            <KV first label="Card payments still to go through" value={gbp(s.processed.pending_pence)} />
            <KV label="Private lessons marked not paid" value={s.private_lessons ? gbp(s.private_lessons.unpaid_pence) : "Not loaded"} />
          </div>
          {unpriced ? <p className="mt-2 text-sm text-fg2">{unpriced === 1 ? "1 private lesson or block has no price, so it isn't counted." : `${unpriced} private lessons or blocks have no price, so they aren't counted.`}</p> : null}
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title="Blocks sold this month" />
        {sold.length === 0 ? <EmptyCopy icon="gift" title="No blocks sold this month" /> : sold.map((b, index) => (
          <Row
            key={b.id}
            first={index === 0}
            title={b.learner_name ?? "Learner"}
            sub={`${b.hours_total_label}, ${b.hours_left_label} left. ${b.source === "app_purchase" ? "Paid in the app" : "Recorded by you"} ${shortDate(b.created_at)}.`}
            right={b.price_pence == null ? "No price" : gbp(b.price_pence)}
          />
        ))}
      </Card>
    </main>
  );
}
