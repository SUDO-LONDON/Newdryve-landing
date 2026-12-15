import type { Metadata } from "next";
import CalendarBoard from "@/components/organisations/CalendarBoard";
import { datesFor, joinCalendars, type CalendarView, type SchoolCalendar } from "@/lib/organisations/calendar";
import type { DeskHoldsResponse, DeskLearnersResponse, DeskPackagesResponse, DeskSchool } from "@/lib/organisations/desk";
import { addDays, londonToday } from "@/lib/organisations/format";
import { orgRead } from "@/lib/organisations/portal";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

type Search = { view?: string; date?: string; hide?: string };

/**
 * The school's calendar (ADR-109): every instructor's day, week or month, for
 * operators and admins alike. The API answers a week at a time, so a month is
 * its six weeks asked together.
 */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const view: CalendarView = search.view === "day" ? "day" : search.view === "month" ? "month" : "week";
  const date = search.date && /^\d{4}-\d{2}-\d{2}$/.test(search.date) ? search.date : londonToday();
  const hidden = (search.hide ?? "").split(",").filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const dates = datesFor(view, date);
  const from = dates[0]!;
  const weeks = Math.ceil(dates.length / 7);
  const returnTo = `/organisations/calendar?view=${view}&date=${date}`;
  // A server page renders once per request, so the time now is fixed for it.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  // The first settles sign-in and which school; the rest are asked together.
  const school = await orgRead<DeskSchool>("/v1/school-desk/me", { returnTo });
  const [parts, holds, learners, packages] = await Promise.all([
    Promise.all(
      Array.from({ length: weeks }, (_, week) =>
        orgRead<SchoolCalendar>(
          `/v1/school-desk/calendar?from=${addDays(from, week * 7)}&days=${Math.min(7, dates.length - week * 7)}`,
          { returnTo }
        )
      )
    ),
    orgRead<DeskHoldsResponse>("/v1/school-desk/holds?status=held&scope=school", { returnTo }),
    orgRead<DeskLearnersResponse>("/v1/school-desk/learners", { returnTo }),
    orgRead<DeskPackagesResponse>("/v1/school-desk/packages", { returnTo }),
  ]);
  return (
    <CalendarBoard
      school={school}
      initial={joinCalendars(parts)}
      initialHolds={holds.items ?? []}
      learners={learners.items ?? []}
      packages={packages.packages ?? []}
      view={view}
      date={date}
      hidden={hidden}
      viewChosen={Boolean(search.view)}
      now={now}
    />
  );
}
