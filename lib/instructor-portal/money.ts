/**
 * The instructor's month in money, from their own statement
 * (`GET /v1/admin/statement`) and expenses. The three sources of money in
 * never overlap: lessons paid through Newdryve or recorded as paid, private
 * lessons recorded as paid, and blocks of hours sold (a lesson paid with
 * hours carries no price of its own). Client-safe and pure.
 */

export interface Statement {
  lessons: number;
  minutes: number;
  processed: { pending_pence: number };
  recorded_receipts: {
    cash_and_bank_pence: number;
    card_after_fees_refunds_pence: number;
    cancellation_after_fees_refunds_pence: number;
    total_pence: number;
  };
  paid_out: { total_pence: number; count: number };
  private_lessons: { lessons: number; recorded_pence: number; unpaid_pence: number; unpriced_lessons: number } | null;
  hours_sold: { blocks: number; minutes: number; recorded_pence: number; unpriced_blocks: number } | null;
}

export interface Block {
  id: string;
  learner_name: string | null;
  name: string | null;
  price_pence: number | null;
  hours_total_label: string;
  hours_left_label: string;
  source: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  amount_pence: number;
  category: string;
  description: string | null;
  incurred_on: string;
  receipt_path: string | null;
}

export const EXPENSE_CATEGORIES = [
  { value: "fuel", label: "Fuel" },
  { value: "maintenance", label: "Maintenance" },
  { value: "insurance", label: "Insurance" },
  { value: "training", label: "Training" },
  { value: "other", label: "Other" },
] as const;

/** A stored category in words; one the list doesn't have is "Other", as in the app. */
export function categoryLabel(value: string): string {
  const known = value.trim().toLowerCase();
  return EXPENSE_CATEGORIES.find((c) => c.value === (known === "vehicle" ? "maintenance" : known))?.label ?? "Other";
}

export interface MoneyIn {
  total: number;
  /** False when private lessons or hours sold couldn't be read, so the total is short. */
  complete: boolean;
}
export function moneyIn(s: Statement): MoneyIn {
  return {
    total: s.recorded_receipts.total_pence + (s.private_lessons?.recorded_pence ?? 0) + (s.hours_sold?.recorded_pence ?? 0),
    complete: Boolean(s.private_lessons && s.hours_sold),
  };
}

export function expensesIn(expenses: Expense[], month: string): Expense[] {
  return expenses.filter((e) => e.incurred_on.slice(0, 7) === month);
}

export function sum(expenses: Expense[]): number {
  return expenses.reduce((total, e) => total + e.amount_pence, 0);
}

/** Each category's total, largest first. */
export function byCategory(expenses: Expense[]): Array<{ label: string; pence: number }> {
  const out = new Map<string, number>();
  for (const e of expenses) out.set(categoryLabel(e.category), (out.get(categoryLabel(e.category)) ?? 0) + e.amount_pence);
  return [...out].map(([label, pence]) => ({ label, pence })).sort((a, b) => b.pence - a.pence);
}

/** "12.50", "£1,200" as pence; null when it isn't an amount of money over nothing and up to £100,000. */
export function parsePounds(value: string): number | null {
  const text = value.trim().replace(/^£\s*/, "").replace(/,(?=\d{3}(\D|$))/g, "");
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const pence = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0") || 0);
  return pence > 0 && pence <= 10_000_000 ? pence : null;
}

/** The month in the address (YYYY-MM), or the one `today` is in. */
export function monthFrom(value: string | string[] | undefined, today: string): string {
  const month = Array.isArray(value) ? value[0] : value;
  return month && /^20\d{2}-(0[1-9]|1[0-2])$/.test(month) ? month : today.slice(0, 7);
}
