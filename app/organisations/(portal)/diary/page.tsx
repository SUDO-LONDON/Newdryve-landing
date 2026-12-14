import { redirect } from "next/navigation";

/** The diary is now the calendar (ADR-109); an old link opens that day there. */
export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  redirect(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `/organisations/calendar?view=day&date=${date}` : "/organisations/calendar");
}
