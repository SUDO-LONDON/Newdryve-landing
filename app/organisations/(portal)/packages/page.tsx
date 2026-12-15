import type { Metadata } from "next";
import LearnerHoursPanel from "@/components/organisations/LearnerHoursPanel";
import OperatorPackages from "@/components/organisations/OperatorPackages";
import PackagesPanel from "@/components/organisations/PackagesPanel";
import { PageHeading } from "@/components/organisations/PortalShell";
import { orgRead } from "@/lib/organisations/portal";
import type { DeskLearnersResponse, DeskPackagesResponse, DeskSchool, SoldHoursResponse } from "@/lib/organisations/desk";
import type { LearnerHoursResponse, PackagesResponse } from "@/lib/organisations/packages";
import { getPortalRole } from "@/lib/organisations/role-server";

export const metadata: Metadata = { title: "Packages" };
export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  const returnTo = "/organisations/packages";
  // ADR-109: an operator reads the school's packages and who has which; admins change them.
  if ((await getPortalRole()) === "operator") {
    // The first settles sign-in and which school; the rest are asked together.
    const school = await orgRead<DeskSchool>("/v1/school-desk/me", { returnTo });
    const [list, sold, learners] = await Promise.all([
      orgRead<DeskPackagesResponse>("/v1/school-desk/packages", { returnTo }),
      orgRead<SoldHoursResponse>("/v1/school-desk/learner-packages", { returnTo }),
      orgRead<DeskLearnersResponse>("/v1/school-desk/learners", { returnTo }),
    ]);
    return <OperatorPackages school={school} packages={list.packages ?? []} sold={sold.items ?? []} learners={learners.items ?? []} />;
  }
  // One after the other: the first settles sign-in and which school before the second is asked.
  const list = await orgRead<PackagesResponse>("/v1/organisations/me/packages", { returnTo });
  const hours = await orgRead<LearnerHoursResponse>("/v1/organisations/me/learner-packages", { returnTo });
  return (
    <>
      <PageHeading title="Packages">
        The packages of lessons you sell and take payment for yourself. When your office books a caller from WhatsApp it
        says which one they paid for; their lessons then come out of those hours, with no card, and they see what they
        have left with you in the Newdryve app.
      </PageHeading>
      <div className="space-y-6">
        <PackagesPanel organisationId={list.organisation_id} packages={list.packages ?? []} />
        <LearnerHoursPanel organisationId={hours.organisation_id} items={hours.items ?? []} />
      </div>
    </>
  );
}
