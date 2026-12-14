import type { Metadata } from "next";
import { PageHeading } from "@/components/organisations/PortalShell";
import { Icon, PillLink } from "@/components/organisations/ui";
import SchoolDayBoard from "@/components/organisations/SchoolDayBoard";
import { addDays, day, londonToday } from "@/lib/organisations/format";
import { orgRead } from "@/lib/organisations/portal";
import type { SchoolDay } from "@/lib/organisations/requests";

export const metadata: Metadata = { title: "Diary" };
export const dynamic = "force-dynamic";

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date: requested } = await searchParams;
  const date = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : londonToday();
  const data = await orgRead<SchoolDay>(`/v1/organisations/me/calendar?date=${date}`, { returnTo: `/organisations/diary?date=${date}` });
  return (
    <>
      <PageHeading title="Diary">
        Every instructor&apos;s day on one timeline. Their own private learners show as &quot;Private lesson&quot; with no
        name.
      </PageHeading>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <PillLink href={`/organisations/diary?date=${addDays(date, -1)}`} variant="secondary" small aria-label="Previous day">
          <Icon name="back" size={20} />
        </PillLink>
        <p className="min-w-40 text-center font-heading text-xl leading-tight tracking-[-0.02em]">{day(date)}</p>
        <PillLink href={`/organisations/diary?date=${addDays(date, 1)}`} variant="secondary" small aria-label="Next day">
          <Icon name="chevron" size={20} />
        </PillLink>
        {date !== londonToday() ? (
          <PillLink href="/organisations/diary" variant="secondary" small>
            Today
          </PillLink>
        ) : null}
      </div>
      <SchoolDayBoard day={data} />
    </>
  );
}
