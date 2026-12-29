import type { Metadata } from "next";
import AppBar, { PageBody } from "@/components/organisations/AppBar";
import { PageHeading } from "@/components/organisations/PortalShell";
import WebsiteInbox from "@/components/organisations/WebsiteInbox";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { orgRead } from "@/lib/organisations/portal";
import type { SiteEnquiriesResponse } from "@/lib/organisations/site-inbox";

export const metadata: Metadata = { title: "Website enquiries" };
export const dynamic = "force-dynamic";

const PAGE = "/organisations/website-enquiries";

/** For the school's admin and its operators (ADR-138): whoever answers one marks it dealt with. */
export default async function WebsiteEnquiriesPage() {
  let enquiries: SiteEnquiriesResponse | null = null;
  try {
    enquiries = await orgRead<SiteEnquiriesResponse>("/v1/school-desk/site/enquiries", { returnTo: PAGE });
  } catch (error) {
    // Said on the page; a redirect (signed out, no school) carries on.
    if (!(error instanceof OrganisationPortalApiError)) throw error;
  }
  return (
    <>
      <AppBar />
      <PageBody>
        <PageHeading title="Website enquiries">
          Messages people send from your school&apos;s own website.
        </PageHeading>
        {enquiries && !enquiries.connected ? (
          <p className="text-[15px] leading-[22px] text-fg2">Your website is not connected yet. Ask Newdryve to connect it.</p>
        ) : (
          <WebsiteInbox enquiries={enquiries} />
        )}
      </PageBody>
    </>
  );
}
