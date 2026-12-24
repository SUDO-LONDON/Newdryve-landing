import type { Metadata } from "next";
import OperatorOrders from "@/components/organisations/OperatorOrders";
import { PageHeading } from "@/components/organisations/PortalShell";
import WebsiteOrders from "@/components/organisations/WebsiteOrders";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { orgRead } from "@/lib/organisations/portal";
import { getPortalRole } from "@/lib/organisations/role-server";
import type { SiteOrdersResponse } from "@/lib/organisations/site-inbox";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

/** What was bought on the school's website, for its admin and its operators. */
export default async function OrdersPage() {
  let orders: SiteOrdersResponse | null = null;
  try {
    orders = await orgRead<SiteOrdersResponse>("/v1/school-desk/site/orders", { returnTo: "/organisations/orders" });
  } catch (error) {
    // Stripe not answering is said on the page; a redirect (signed out) carries on.
    if (!(error instanceof OrganisationPortalApiError)) throw error;
  }
  if ((await getPortalRole()) === "operator") return <OperatorOrders orders={orders} />;
  return (
    <>
      <PageHeading title="Orders">What people buy on your school&apos;s own website, such as experience days and vouchers.</PageHeading>
      {orders && !orders.connected ? (
        <p className="text-[15px] leading-[22px] text-fg2">Your website is not connected yet. Ask Newdryve to connect it.</p>
      ) : (
        <WebsiteOrders data={orders} refunds="To refund an order, open it in your Stripe dashboard." />
      )}
    </>
  );
}
