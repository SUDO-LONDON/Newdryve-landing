import AppBar, { PageBody } from "@/components/organisations/AppBar";
import LearnerRecordView from "@/components/organisations/LearnerRecordView";
import { Card, EmptyCopy, PageHeading, PillLink } from "@/components/organisations/ui";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import type { LearnerRecord } from "@/lib/organisations/learner-record";
import { orgRead } from "@/lib/organisations/portal";

/** One learner's record, asked for by `query`; null when the address names nobody. */
export default async function LearnerRecordPage({ query, returnTo }: { query: string | null; returnTo: string }) {
  let record: LearnerRecord | null = null;
  if (query) {
    try {
      record = await orgRead<LearnerRecord>(`/v1/school-desk/learner-record?${query}`, { returnTo });
    } catch (err) {
      if (!(err instanceof OrganisationPortalApiError) || err.status !== 404) throw err;
    }
  }
  return (
    <>
      <AppBar />
      <PageBody>
        <PillLink href="/organisations/students" small variant="secondary" icon="back" className="mb-4">Students</PillLink>
        {record ? (
          <>
            <PageHeading title={record.learner.name} />
            {/* Keyed, so another learner's page never keeps this one's notes. */}
            <LearnerRecordView key={record.learner.key} record={record} now={new Date().getTime()} />
          </>
        ) : (
          <Card as="div"><EmptyCopy icon="user" title="This learner isn't on your school's list" body="They may have deleted their account, or been taken off the list." /></Card>
        )}
      </PageBody>
    </>
  );
}
