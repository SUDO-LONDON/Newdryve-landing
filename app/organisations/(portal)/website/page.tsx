import type { Metadata } from "next";
import { PageHeading } from "@/components/organisations/PortalShell";
import WebsiteEditor from "@/components/organisations/WebsiteEditor";
import { Notice, PillLink } from "@/components/organisations/ui";
import { londonToday } from "@/lib/organisations/format";
import { orgRead } from "@/lib/organisations/portal";
import { OPERATOR_HOME } from "@/lib/organisations/role";
import { getPortalRole } from "@/lib/organisations/role-server";
import type { SiteResponse } from "@/lib/organisations/site";

export const metadata: Metadata = { title: "Website" };
export const dynamic = "force-dynamic";

export default async function WebsitePage() {
  // The website is the school admin's to change: an operator is told so, and the API is not asked.
  if ((await getPortalRole()) === "operator") {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <Notice tone="grey" title="Only your school's admin can change the website" titleAs="h2">
          <p>Prices, dates and areas on the website are set by the person who runs your school. Ask them if something needs changing.</p>
        </Notice>
        <PillLink href={OPERATOR_HOME} variant="secondary" small>
          Back to the calendar
        </PillLink>
      </div>
    );
  }
  const { site } = await orgRead<SiteResponse>("/v1/school-desk/site", { returnTo: "/organisations/website" });
  return (
    <>
      <PageHeading title="Website">
        The prices, dates and areas shown on your school&apos;s own website. Change them here and your website shows the
        change within a minute.
      </PageHeading>
      {site ? (
        <WebsiteEditor site={site} today={londonToday()} />
      ) : (
        <p className="text-[15px] leading-[22px] text-fg2">Your website is not connected yet. Ask Newdryve to connect it.</p>
      )}
    </>
  );
}
