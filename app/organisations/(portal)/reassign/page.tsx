import type { Metadata } from "next";
import { PageHeading } from "@/components/organisations/PortalShell";
import ReassignLessons from "@/components/organisations/ReassignLessons";
import { londonToday } from "@/lib/organisations/format";
import { orgRead } from "@/lib/organisations/portal";
import type { LessonsToReassignResponse, ReassignMember } from "@/lib/organisations/reassign";
import type { SchoolDay } from "@/lib/organisations/requests";

export const metadata: Metadata = { title: "Lessons to reassign" };
export const dynamic = "force-dynamic";

export default async function ReassignPage() {
  const returnTo = "/organisations/reassign";
  const data = await orgRead<LessonsToReassignResponse>("/v1/organisations/me/lessons-to-reassign", { returnTo });
  // The school's current instructors, from its day: only asked for when there is something to give.
  let members: ReassignMember[] = [];
  if (data.items?.length) {
    const today = await orgRead<SchoolDay>(`/v1/organisations/me/calendar?date=${londonToday()}`, { returnTo });
    members = today.instructors.map((i) => ({ instructor_id: i.instructor_id, name: i.name }));
  }
  return (
    <>
      <PageHeading eyebrow="Paid with your hours" title="Lessons to reassign">
        Lessons booked with your school&rsquo;s hours whose instructor has left your school. Give each to another of
        your instructors, or leave it. The lesson keeps its time, pickup and hours. A booked lesson stays booked with
        the new instructor; a request goes to them to accept.
      </PageHeading>
      <ReassignLessons organisationId={data.organisation_id} items={data.items ?? []} members={members} />
    </>
  );
}
