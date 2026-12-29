import MonthBar from "@/components/instructor-portal/MonthBar";
import { Card, EmptyCopy, PageHeading, Row, Stat, StatusPill } from "@/components/organisations/ui";
import { loadDiary, requireInstructor } from "@/lib/instructor-portal/api";
import { isLesson, statusOf, tally, titleOf } from "@/lib/instructor-portal/diary";
import { monthFrom } from "@/lib/instructor-portal/money";
import { addMonths, fullDay } from "@/lib/organisations/calendar";
import { addDays, gbp, hours, londonToday, time } from "@/lib/organisations/format";

export const dynamic = "force-dynamic";

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const month = monthFrom((await searchParams).month, londonToday());
  const first = `${month}-01`;
  const [, diary] = await Promise.all([requireInstructor(), loadDiary(first, addDays(addMonths(first, 1), -1))]);
  const days = diary.days.map((day) => ({ ...day, items: day.items.filter(isLesson) })).filter((day) => day.items.length);
  const total = tally(diary.days);
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:pb-10">
      <PageHeading title="Bookings" action={<MonthBar month={month} path="/instructors/portal/bookings" />} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat value={String(total.lessons)} label="Lessons" />
        <Stat value={hours(total.minutes)} label="Hours" />
        {total.requests ? <Stat value={String(total.requests)} label="Requests waiting for you" /> : null}
      </div>
      <Card className="mt-5" pad="px-5 py-2">
        {days.length === 0 ? <EmptyCopy icon="calendar" title="No lessons this month" /> : days.map((day) => (
          <section key={day.date} className="py-3">
            <h2 className="text-[15px] font-semibold text-fg2">{fullDay(day.date)}</h2>
            {day.items.map((item, index) => (
              <Row
                key={`${item.kind}:${item.id}`}
                first={index === 0}
                title={titleOf(item)}
                sub={`${time(item.starts_at)} to ${time(item.ends_at)}${item.pickup_label ? `, ${item.pickup_label}` : ""}`}
                right={
                  <span className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                    {item.paid_with_hours ? <span>Paid with hours</span> : item.price_pence ? <span>{gbp(item.price_pence)}</span> : null}
                    <StatusPill label={statusOf(item)} tone={item.kind === "request" ? "pink" : item.status === "completed" ? "grey" : "mint"} />
                  </span>
                }
              />
            ))}
          </section>
        ))}
      </Card>
      <p className="mt-3 text-sm text-fg2">Cancelled lessons aren&apos;t shown. Accept, move or cancel a lesson in the Newdryve app.</p>
    </main>
  );
}
