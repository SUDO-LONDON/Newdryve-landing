"use client";

import AppBar, { PageBody } from "@/components/organisations/AppBar";
import WebsiteOrders from "@/components/organisations/WebsiteOrders";
import type { SiteOrdersResponse } from "@/lib/organisations/site-inbox";

/** The operator's Orders tab: what was bought on their school's website, under the operator's top bar. */
export default function OperatorOrders({ orders }: { orders: SiteOrdersResponse | null }) {
  return (
    <>
      <AppBar />
      <PageBody>
        <h1 className="mb-2 font-heading text-[28px] leading-tight tracking-[-0.02em]">Orders</h1>
        {orders && !orders.connected ? (
          <p className="text-[15px] leading-[22px] text-fg2">Your school&apos;s website is not connected yet, so there are no orders to show.</p>
        ) : (
          <WebsiteOrders data={orders} refunds="Refunds are made by your school's admin." />
        )}
      </PageBody>
    </>
  );
}
