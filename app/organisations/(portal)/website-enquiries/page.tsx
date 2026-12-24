import type { Metadata } from "next";
import { PageHeading } from "@/components/organisations/PortalShell";
import WebsiteInbox from "@/components/organisations/WebsiteInbox";
import { Notice, PillLink } from "@/components/organisations/ui";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { orgRead } from "@/lib/organisations/portal";
import { getPortalRole } from "@/lib/organisations/role-server";
import type { SiteEnquiriesResponse } from "@/lib/organisations/site-inbox";

export const metadata: Metadata = { title: "Website enquiries" };
export const dynamic = "force-dynamic";

const PAGE = "/organisations/website-enquiries";

export default async function WebsiteEnquiriesPage() {
  // Enquiries are the school admin's to see: an operator has the orders in their own tab, and the API is not asked.
  if ((await getPortalRole()) === "operator") {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <Notice tone="grey" title="Only your school's admin can see website enquiries" titleAs="h2">
          <p>Messages from the website go to the person who runs your school. What people buy there is in your Orders tab.</p>
        </Notice>
        <PillLink href="/organisations/orders" variant="secondary" small>
          See orders
        </PillLink>
      </div>
    );
  }
  let enquiries: SiteEnquiriesResponse | null = null;
  try {
    enquiries = await orgRead<SiteEnquiriesResponse>("/v1/school-desk/site/enquiries", { returnTo: PAGE });
  } catch (error) {
    // Said on the page; a redirect (signed out, no school) carries on.
    if (!(error instanceof OrganisationPortalApiError)) throw error;
  }
  return (
    <>
      <PageHeading title="Website enquiries">
        Messages people send from your school&apos;s own website.
      </PageHeading>
      {enquiries && !enquiries.connected ? (
        <p className="text-[15px] leading-[22px] text-fg2">Your website is not connected yet. Ask Newdryve to connect it.</p>
      ) : (
        <WebsiteInbox enquiries={enquiries} />
      )}
    </>
  );
}
