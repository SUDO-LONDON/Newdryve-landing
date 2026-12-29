"use client";

import type { TimesheetInstructor, TimesheetResponse } from "@/lib/organisations/types";
import { addDays, day, gbp, hours, mondayOf, londonToday, prepaidText } from "@/lib/organisations/format";
import { Card, EmptyCopy, Pill, PillLink, Stat } from "@/components/organisations/ui";

/**
 * Hours per instructor per day for one week. "Taught" is completed lessons at
 * their booked length.
 */
export default function TimesheetView({ data }: { data: TimesheetResponse }) {
  const week = data.week_start;
  const thisWeek = mondayOf(londonToday());
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const sum = (key: keyof TimesheetInstructor["totals"]) => data.instructors.reduce((n, i) => n + (i.totals[key] ?? 0), 0);
  const prepaid = prepaidText(sum("prepaid_lessons"), sum("prepaid_value_pence"));

  function downloadCsv() {
    const header = ["Instructor", ...days.map((d) => `${day(d)} taught (h)`), "Taught (h)", "Lessons", "No-shows", "Cancelled by instructor", "Cancelled by learner", "Takings (£)", "Lessons paid with hours", "Paid with hours, worth (£)"];
    const rows = data.instructors.map((i) => [
      i.name,
      ...i.days.map((d) => (d.lesson_minutes / 60).toFixed(2)),
      (i.totals.lesson_minutes / 60).toFixed(2),
      String(i.totals.lessons),
      String(i.totals.no_shows),
      String(i.totals.cancelled_by_instructor),
      String(i.totals.cancelled_by_learner),
      (i.totals.revenue_pence / 100).toFixed(2),
      String(i.totals.prepaid_lessons ?? 0),
      ((i.totals.prepaid_value_pence ?? 0) / 100).toFixed(2),
    ]);
    // Quote every cell and neutralise spreadsheet formulas in names.
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `timesheet-${week}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <PillLink href={`/organisations/timesheets?week=${addDays(week, -7)}`} variant="secondary" small icon="back" aria-label="Previous week" />
          <p className="min-w-[12rem] px-1 text-center text-[15px] font-semibold">
            {day(week)} to {day(addDays(week, 6))}
          </p>
          <PillLink
            href={`/organisations/timesheets?week=${addDays(week, 7)}`}
            variant="secondary"
            small
            icon="chevron"
            aria-disabled={week >= thisWeek}
            className={week >= thisWeek ? "pointer-events-none opacity-55" : undefined}
            aria-label="Next week"
          />
          {week !== thisWeek ? (
            <PillLink href="/organisations/timesheets" variant="outline" small>
              This week
            </PillLink>
          ) : null}
        </div>
        <Pill variant="secondary" small onClick={downloadCsv}>
          Download CSV
        </Pill>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Taught" value={hours(sum("lesson_minutes"))} />
        <Stat label="Lessons" value={String(sum("lessons"))} />
        <Stat label="Takings" value={gbp(sum("revenue_pence"))} sub={prepaid ? `Plus ${prepaid}` : undefined} />
      </div>

      {data.instructors.length === 0 ? (
        <Card as="div" className="mt-6">
          <EmptyCopy icon="users" title="No instructors are linked yet" />
        </Card>
      ) : (
        <>
          {/* Phones: one card per instructor. */}
          <ul className="mt-4 space-y-3 md:hidden">
            {data.instructors.map((i) => (
              <Card as="li" key={i.instructor_id} radius="tile" pad="p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-base font-semibold">{i.name}</p>
                  <p className="text-[15px] font-semibold">{hours(i.totals.lesson_minutes)}</p>
                </div>
                <p className="mt-0.5 text-sm text-fg2">
                  {i.totals.lessons} lessons · {gbp(i.totals.revenue_pence)}
                  {prepaidText(i.totals.prepaid_lessons, i.totals.prepaid_value_pence) ? ` · ${prepaidText(i.totals.prepaid_lessons, i.totals.prepaid_value_pence)}` : ""}
                  {i.totals.no_shows ? ` · ${i.totals.no_shows} no-show` : ""}
                  {i.totals.cancelled_by_instructor ? ` · ${i.totals.cancelled_by_instructor} cancelled by them` : ""}
                </p>
                <dl className="mt-3 grid grid-cols-7 gap-1 text-center">
                  {i.days.map((d) => (
                    <div key={d.date} className={`rounded-inner py-1.5 ${d.lesson_minutes ? "bg-mint-soft" : "bg-grey"}`}>
                      <dt className="text-xs font-semibold text-fg2">{day(d.date).slice(0, 2)}</dt>
                      <dd className="text-xs font-semibold">{d.lesson_minutes ? hours(d.lesson_minutes).replace(/ /g, "") : "–"}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            ))}
          </ul>

          {/* Wider screens: the sheet. */}
          <Card as="div" pad="p-0" className="mt-4 hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-[15px]">
                <thead>
                  <tr className="border-b-[1.5px] border-line text-sm font-semibold text-fg2">
                    <th scope="col" className="sticky left-0 bg-card px-4 py-3 font-semibold">Instructor</th>
                    {days.map((d) => (
                      <th key={d} scope="col" className="px-2 py-3 text-right font-semibold">{day(d)}</th>
                    ))}
                    <th scope="col" className="px-3 py-3 text-right font-semibold">Taught</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Takings</th>
                  </tr>
                </thead>
                <tbody>
                  {data.instructors.map((i) => (
                    <tr key={i.instructor_id} className="border-b-[1.5px] border-line">
                      <th scope="row" className="sticky left-0 bg-card px-4 py-3 font-semibold">
                        {i.name}
                        <span className="block text-sm font-normal text-fg2">
                          {i.totals.lessons} lessons
                          {prepaidText(i.totals.prepaid_lessons, i.totals.prepaid_value_pence) ? ` · ${prepaidText(i.totals.prepaid_lessons, i.totals.prepaid_value_pence)}` : ""}
                          {i.totals.no_shows ? ` · ${i.totals.no_shows} no-show` : ""}
                          {i.totals.cancelled_by_instructor ? ` · ${i.totals.cancelled_by_instructor} cancelled by them` : ""}
                        </span>
                      </th>
                      {i.days.map((d) => (
                        <td key={d.date} className="px-2 py-3 text-right align-top">
                          <span className={d.lesson_minutes ? "font-semibold" : "text-fg2"}>{d.lesson_minutes ? hours(d.lesson_minutes) : "–"}</span>
                        </td>
                      ))}
                      <td className="px-3 py-3 text-right align-top font-bold">{hours(i.totals.lesson_minutes)}</td>
                      <td className="px-4 py-3 text-right align-top">{gbp(i.totals.revenue_pence)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="font-bold">
                  <tr>
                    <th scope="row" className="sticky left-0 bg-card px-4 py-3">All instructors</th>
                    {days.map((d, index) => (
                      <td key={d} className="px-2 py-3 text-right">
                        {hours(data.instructors.reduce((n, i) => n + (i.days[index]?.lesson_minutes ?? 0), 0))}
                      </td>
                    ))}
                    <td className="px-3 py-3 text-right">{hours(sum("lesson_minutes"))}</td>
                    <td className="px-4 py-3 text-right">{gbp(sum("revenue_pence"))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        </>
      )}
      <p className="mt-3 text-sm text-fg2">
        Taught counts completed lessons at their booked length.
      </p>
    </div>
  );
}
