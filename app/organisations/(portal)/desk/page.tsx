import type { Metadata } from "next";
import DeskBoard from "@/components/organisations/DeskBoard";
import { PageHeading } from "@/components/organisations/PortalShell";
import { orgRead } from "@/lib/organisations/portal";
import type { DeskHoldsResponse, DeskSchool } from "@/lib/organisations/desk";

export const metadata: Metadata = { title: "Desk" };
export const dynamic = "force-dynamic";

export default async function DeskPage() {
  const returnTo = "/organisations/desk";
  // One after the other: the first settles sign-in and which school before the second is asked.
  const school = await orgRead<DeskSchool>("/v1/school-desk/me", { returnTo });
  const holds = await orgRead<DeskHoldsResponse>("/v1/school-desk/holds?status=held", { returnTo });
  return (
    <>
      <PageHeading title="Desk">
        For a caller on the phone. Find the earliest time one of your instructors is free, hold it, and we text the caller
        a link to confirm. It&apos;s booked once they do.
      </PageHeading>
      <DeskBoard school={school} holds={holds.items ?? []} />
    </>
  );
}
