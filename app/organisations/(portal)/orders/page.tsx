import type { Metadata } from "next";
import OperatorOrders from "@/components/organisations/OperatorOrders";
import { PageHeading } from "@/components/organisations/PortalShell";
import SchoolMoneyCard from "@/components/organisations/SchoolMoneyCard";
import WebsiteOrders from "@/components/organisations/WebsiteOrders";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { orgRead } from "@/lib/organisations/portal";
import type { SchoolMoney } from "@/lib/organisations/payments";
import { getPortalRole } from "@/lib/organisations/role-server";
import type { SiteOrdersResponse } from "@/lib/organisations/site-inbox";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

const PAGE = "/organisations/orders";

/** Null when Stripe did not answer, which the page says. A redirect (signed out) carries on. */
async function read<T>(path: string): Promise<T | null> {
  try {
    return await orgRead<T>(path, { returnTo: PAGE });
  } catch (error) {
    if (error instanceof OrganisationPortalApiError) return null;
    throw error;
  }
}

/** What was bought on the school's website, for its admin and its operators. The money side is the admin's only. */
export default async function OrdersPage() {
  const ordersRead = "/v1/school-desk/site/orders";
  if ((await getPortalRole()) === "operator") return <OperatorOrders orders={await read<SiteOrdersResponse>(ordersRead)} />;
  const [orders, money] = await Promise.all([read<SiteOrdersResponse>(ordersRead), read<SchoolMoney>("/v1/organisations/me/payments/money")]);
  return (
    <>
      <PageHeading title="Orders">What people buy on your school&apos;s own website, such as experience days and vouchers.</PageHeading>
      <div className="space-y-6">
        <SchoolMoneyCard money={money} />
        {orders && !orders.connected ? (
          <p className="text-[15px] leading-[22px] text-fg2">Your website is not connected yet. Ask Newdryve to connect it.</p>
        ) : (
          <WebsiteOrders data={orders} refunds="To refund an order, open Stripe." />
        )}
      </div>
    </>
  );
}
