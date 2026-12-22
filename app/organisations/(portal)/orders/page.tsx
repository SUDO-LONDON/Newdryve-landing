import type { Metadata } from "next";
import { redirect } from "next/navigation";
import OperatorOrders from "@/components/organisations/OperatorOrders";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { orgRead } from "@/lib/organisations/portal";
import { getPortalRole } from "@/lib/organisations/role-server";
import type { SiteOrdersResponse } from "@/lib/organisations/site-inbox";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

/** An operator's Orders tab: what was bought on the school's website. An admin has the same list beside the enquiries. */
export default async function OrdersPage() {
  if ((await getPortalRole()) !== "operator") redirect("/organisations/website-enquiries");
  let orders: SiteOrdersResponse | null = null;
  try {
    orders = await orgRead<SiteOrdersResponse>("/v1/school-desk/site/orders", { returnTo: "/organisations/orders" });
  } catch (error) {
    // Stripe not answering is said on the page; a redirect (signed out) carries on.
    if (!(error instanceof OrganisationPortalApiError)) throw error;
  }
  return <OperatorOrders orders={orders} />;
}
