"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Card, CardHeader, EmptyCopy, Field, IconButton, KV, Notice, Pill, Row, Select, Stat, Toast, useConfirm } from "@/components/organisations/ui";
import { byCategory, categoryLabel, EXPENSE_CATEGORIES, parsePounds, sum, type Expense } from "@/lib/instructor-portal/money";
import { call, errorMessage } from "@/lib/organisations/call";
import { addMonths } from "@/lib/organisations/calendar";
import { addDays, gbp, longDate, shortDate } from "@/lib/organisations/format";

const API = "/instructors/portal/api";

export default function ExpensesBoard({ month, today, expenses }: { month: string; today: string; expenses: Expense[] }) {
  const router = useRouter();
  const lastDay = addDays(addMonths(`${month}-01`, 1), -1);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("fuel");
  const [date, setDate] = useState(month === today.slice(0, 7) ? today : lastDay < today ? lastDay : today);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ask, confirmBox] = useConfirm();

  async function add(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const pence = parsePounds(amount);
    setAmountError(pence ? null : "Type an amount, such as 45.50.");
    if (!pence) return;
    setBusy(true);
    setError(null);
    try {
      await call(`${API}/expenses`, { method: "POST", body: { amount_pence: pence, category, incurred_on: date, description: note.trim() || null } });
      setAmount("");
      setNote("");
      setToast(`${gbp(pence)} added on ${shortDate(date)}.`);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove(expense: Expense) {
    const yes = await ask({
      title: `Delete this ${gbp(expense.amount_pence)} expense?`,
      body: `${expense.description || categoryLabel(expense.category)}, ${longDate(expense.incurred_on)}. ${expense.receipt_path ? "Its receipt photo is deleted too. " : ""}This can't be undone.`,
      yes: "Delete",
      danger: true,
    });
    if (!yes) return;
    setRemoving(expense.id);
    setError(null);
    try {
      await call(`${API}/expenses/${expense.id}`, { method: "DELETE" });
      setToast("Expense deleted.");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRemoving(null);
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
        <Card pad="px-5 py-2">
          {expenses.length === 0 ? <EmptyCopy icon="doc" title="No expenses this month" /> : expenses.map((expense, index) => (
            <Row
              key={expense.id}
              first={index === 0}
              title={expense.description || categoryLabel(expense.category)}
              sub={
                <>
                  {expense.description ? `${categoryLabel(expense.category)}, ` : ""}{shortDate(expense.incurred_on)}
                  {expense.receipt_path ? (
                    <>
                      {". "}
                      <a href={`${API}/receipt?path=${encodeURIComponent(expense.receipt_path)}`} target="_blank" rel="noreferrer" className="font-semibold text-fg1 underline underline-offset-4">Receipt</a>
                    </>
                  ) : null}
                </>
              }
              right={
                <span className="flex items-center gap-1">
                  {gbp(expense.amount_pence)}
                  <IconButton tone="plain" icon="trash" label={`Delete ${gbp(expense.amount_pence)}, ${shortDate(expense.incurred_on)}`} disabled={removing !== null} onClick={() => remove(expense)} />
                </span>
              }
            />
          ))}
        </Card>
      </div>
      <div className="space-y-5 max-lg:order-first">
        <Stat tone="mint" value={gbp(sum(expenses))} label="Spent this month" />
        <Card>
          <CardHeader title="Add an expense" />
          <form onSubmit={add} className="mt-4 space-y-4" noValidate>
            <Field label="Amount in pounds" inputMode="decimal" autoComplete="off" value={amount} error={amountError} onChange={(e) => setAmount(e.target.value)} />
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
            <Field label="Date" type="date" required max={today} value={date} onChange={(e) => { if (e.target.value) setDate(e.target.value); }} />
            <Field label="Note" optional maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            <Pill type="submit" full busy={busy}>{busy ? "Adding…" : "Add expense"}</Pill>
          </form>
          <p className="mt-3 text-sm text-fg2">To keep a receipt photo with it, scan the receipt in the app.</p>
        </Card>
        {expenses.length ? (
          <Card>
            <CardHeader title="By category" />
            <div className="mt-2">{byCategory(expenses).map((c, index) => <KV key={c.label} first={index === 0} label={c.label} value={gbp(c.pence)} />)}</div>
          </Card>
        ) : null}
      </div>
      {confirmBox}
      {toast ? <Toast onDone={() => setToast(null)}>{toast}</Toast> : null}
    </div>
  );
}
