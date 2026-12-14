import type { Metadata } from "next";
import CalendarBoard from "@/components/organisations/CalendarBoard";
import { PageHeading } from "@/components/organisations/PortalShell";
import { weekOf, type CalendarView, type SchoolCalendar } from "@/lib/organisations/calendar";
import type { DeskHoldsResponse, DeskLearnersResponse, DeskSchool } from "@/lib/organisations/desk";
import { londonToday } from "@/lib/organisations/format";
import { orgRead } from "@/lib/organisations/portal";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

type Search = { view?: string; date?: string; hide?: string };

/** The school's calendar (ADR-109): every instructor's week or day, for operators and admins alike. */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const view: CalendarView = search.view === "day" ? "day" : "week";
  const date = search.date && /^\d{4}-\d{2}-\d{2}$/.test(search.date) ? search.date : londonToday();
  const hidden = (search.hide ?? "").split(",").filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const from = view === "week" ? weekOf(date)[0]! : date;
  const returnTo = `/organisations/calendar?view=${view}&date=${date}`;
  // A server page renders once per request, so the time now is fixed for it.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  // The first settles sign-in and which school; the rest are asked together.
  const school = await orgRead<DeskSchool>("/v1/school-desk/me", { returnTo });
  const [calendar, holds, learners] = await Promise.all([
    orgRead<SchoolCalendar>(`/v1/school-desk/calendar?from=${from}&days=${view === "week" ? 7 : 1}`, { returnTo }),
    orgRead<DeskHoldsResponse>("/v1/school-desk/holds?status=held&scope=school", { returnTo }),
    orgRead<DeskLearnersResponse>("/v1/school-desk/learners", { returnTo }),
  ]);
  return (
    <>
      <PageHeading title="Calendar">
        Every instructor&apos;s lessons at {school.organisation.name}. Click a free time to hold it for a caller.
      </PageHeading>
      <CalendarBoard
        school={school}
        initial={calendar}
        initialHolds={holds.items ?? []}
        learners={learners.items ?? []}
        view={view}
        date={date}
        hidden={hidden}
        viewChosen={Boolean(search.view)}
        now={now}
      />
    </>
  );
}
