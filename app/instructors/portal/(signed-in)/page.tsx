import InstructorCalendar from "@/components/instructor-portal/InstructorCalendar";
import { loadDiary, requireInstructor } from "@/lib/instructor-portal/api";
import { isDate } from "@/lib/instructor-portal/diary";
import { datesFor, type CalendarView } from "@/lib/organisations/calendar";
import { londonToday } from "@/lib/organisations/format";

export const dynamic = "force-dynamic";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  const { view: asked, date } = await searchParams;
  const chosen = asked === "day" || asked === "week" || asked === "month";
  const view: CalendarView = chosen ? asked : "week";
  const anchor = isDate(date) ? date : londonToday();
  const dates = datesFor(view, anchor);
  const [, diary] = await Promise.all([requireInstructor(), loadDiary(dates[0]!, dates[dates.length - 1]!)]);
  // eslint-disable-next-line react-hooks/purity -- a request's own time, passed down so the browser draws the same page
  return <InstructorCalendar initial={diary} view={view} date={anchor} viewChosen={chosen} now={Date.now()} />;
}
