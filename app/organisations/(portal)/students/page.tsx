import type { Metadata } from "next";
import { PageHeading } from "@/components/organisations/PortalShell";
import StudentsBoard from "@/components/organisations/StudentsBoard";
import type { DeskHoldsResponse, DeskLearnersResponse, DeskPackagesResponse, DeskSchool } from "@/lib/organisations/desk";
import { orgRead } from "@/lib/organisations/portal";

export const metadata: Metadata = { title: "Students" };
export const dynamic = "force-dynamic";

/** Students (ADR-109): find, add, book and sell, for operators and admins alike. */
export default async function StudentsPage() {
  const returnTo = "/organisations/students";
  // The first settles sign-in and which school; the rest are asked together.
  const school = await orgRead<DeskSchool>("/v1/school-desk/me", { returnTo });
  const [learners, holds, packages] = await Promise.all([
    orgRead<DeskLearnersResponse>("/v1/school-desk/learners", { returnTo }),
    orgRead<DeskHoldsResponse>("/v1/school-desk/holds?status=held&scope=school", { returnTo }),
    orgRead<DeskPackagesResponse>("/v1/school-desk/packages", { returnTo }),
  ]);
  return (
    <>
      <PageHeading title="Students">
        Find a learner, add a new one, hold their first lesson or sell them a package. A held time is texted to them to
        confirm, and it&apos;s booked once they do.
      </PageHeading>
      <StudentsBoard school={school} learners={learners.items ?? []} packages={packages.packages ?? []} holds={holds.items ?? []} />
    </>
  );
}
