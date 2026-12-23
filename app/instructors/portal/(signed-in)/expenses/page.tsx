import ExpensesBoard from "@/components/instructor-portal/ExpensesBoard";
import MonthBar from "@/components/instructor-portal/MonthBar";
import { PageHeading } from "@/components/organisations/ui";
import { portalRead, requireInstructor } from "@/lib/instructor-portal/api";
import { expensesIn, monthFrom, type Expense } from "@/lib/instructor-portal/money";
import { londonToday } from "@/lib/organisations/format";

export const dynamic = "force-dynamic";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const today = londonToday();
  const month = monthFrom((await searchParams).month, today);
  const [, { items }] = await Promise.all([requireInstructor(), portalRead<{ items: Expense[] }>("/v1/admin/expenses")]);
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:pb-10">
      <PageHeading title="Expenses" action={<MonthBar month={month} path="/instructors/portal/expenses" />} />
      <ExpensesBoard key={month} month={month} today={today} expenses={expensesIn(items, month)} />
    </main>
  );
}
