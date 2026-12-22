import type { Metadata } from "next";
import { PageHeading } from "@/components/organisations/PortalShell";
import WebsiteInbox from "@/components/organisations/WebsiteInbox";
import { Notice, PillLink } from "@/components/organisations/ui";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { orgRead } from "@/lib/organisations/portal";
import { getPortalRole } from "@/lib/organisations/role-server";
import type { SiteEnquiriesResponse, SiteOrdersResponse } from "@/lib/organisations/site-inbox";

export const metadata: Metadata = { title: "Website enquiries" };
export const dynamic = "force-dynamic";

const PAGE = "/organisations/website-enquiries";

/** Null when this half could not be read, so the other half still shows. A redirect (signed out, no school) carries on. */
async function readHalf<T>(path: string): Promise<T | null> {
  try {
    return await orgRead<T>(path, { returnTo: PAGE });
  } catch (e) {
    if (e instanceof OrganisationPortalApiError) return null;
    throw e;
  }
}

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
  const [enquiries, orders] = await Promise.all([
    readHalf<SiteEnquiriesResponse>("/v1/school-desk/site/enquiries"),
    readHalf<SiteOrdersResponse>("/v1/school-desk/site/orders"),
  ]);
  const connected = enquiries?.connected ?? orders?.connected ?? true;
  return (
    <>
      <PageHeading title="Website enquiries">
        Everything that comes in from your school&apos;s own website: messages people send, and orders they pay for.
      </PageHeading>
      {connected ? (
        <WebsiteInbox enquiries={enquiries} orders={orders} />
      ) : (
        <p className="text-[15px] leading-[22px] text-fg2">Your website is not connected yet. Ask Newdryve to connect it.</p>
      )}
    </>
  );
}
