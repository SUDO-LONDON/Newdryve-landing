"use client";

import { Card, EmptyCopy, Notice, StatusPill } from "@/components/organisations/ui";
import { day, gbp, londonDateOf, time } from "@/lib/organisations/format";
import { mailHref, ORDER_STATUS, slotTime, telHref, type SiteOrder, type SiteOrdersResponse } from "@/lib/organisations/site-inbox";

/** "Mon 21 Dec 2026, 9:00am" in London. */
export function when(iso: string): string {
  const date = londonDateOf(iso);
  return `${day(date)} ${date.slice(0, 4)}, ${time(iso)}`;
}

export function Unread({ what }: { what: string }) {
  return (
    <Notice tone="red" icon="alert" title={`Your website ${what} could not be loaded`}>
      <p>Nothing is lost. Reload the page in a minute to try again.</p>
    </Notice>
  );
}

const LINK = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4 [overflow-wrap:anywhere]";

/** Ways to reach someone, each a tap away. */
export function Contact({ email, phone }: { email: string | null; phone: string | null }) {
  const tel = phone ? telHref(phone) : null;
  return (
    <div className="flex flex-wrap gap-x-5 text-[15px] leading-[21px]">
      {phone ? tel ? <a href={tel} className={LINK}>{phone}</a> : <span className="inline-flex min-h-11 items-center">{phone}</span> : null}
      {email ? <a href={mailHref(email)} className={LINK}>{email}</a> : null}
    </div>
  );
}

/**
 * Orders paid through the school's own website, for the Orders page of its
 * admin and its operators. Null when they could not be read. `refunds` says where a refund is made, which differs by who is looking.
 */
export default function WebsiteOrders({ data, refunds }: { data: SiteOrdersResponse | null; refunds: string }) {
  if (!data) return <Unread what="orders" />;
  if (!data.orders.length) {
    return (
      <Card as="div">
        <EmptyCopy icon="card" title="No orders yet" body={<>When someone pays for something on your school&apos;s website, such as a voucher or an experience day, it appears here.</>} />
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm leading-5 text-fg2">From the last 12 months, newest first. {refunds}</p>
      <ul className="space-y-3">
        {data.orders.map((o) => (
          <li key={o.id}>
            <OrderCard order={o} />
          </li>
        ))}
      </ul>
      {data.more ? <p className="text-sm leading-5 text-fg2">Older orders are in your school&apos;s Stripe account.</p> : null}
    </div>
  );
}

function OrderCard({ order }: { order: SiteOrder }) {
  const status = ORDER_STATUS[order.status];
  return (
    <Card as="article" aria-label={`Order from ${order.customer.name ?? "a customer"}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-[21px] [overflow-wrap:anywhere]">{order.customer.name ?? "Name not given"}</h3>
          <p className="mt-0.5 text-sm leading-5 text-fg2">{when(order.created_at)}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusPill label={status.label} tone={status.tone} />
          <p className="font-heading text-xl leading-tight tracking-[-0.02em]">{gbp(order.total_pence)}</p>
        </div>
      </div>
      <ul className="mt-3 space-y-1 text-[15px] leading-[22px]">
        {order.items.map((item, n) => (
          <li key={n} className="flex justify-between gap-4">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {item.quantity > 1 ? `${item.quantity} × ` : ""}
              {item.name}
            </span>
            {order.items.length > 1 ? <span className="shrink-0 text-fg2">{gbp(item.total_pence)}</span> : null}
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1 text-[15px] leading-[22px]">
        {order.slot ? <Fact label="Booked for" value={`${day(order.slot.date)} ${order.slot.date.slice(0, 4)}, ${slotTime(order.slot.time)}`} /> : null}
        {order.detail ? <Fact label={order.detail.label} value={order.detail.value} /> : null}
        {order.answers?.map((a) => <Fact key={a.label} label={a.label} value={a.value} />)}
        {order.address ? <Fact label="Post to" value={order.address.join(", ")} /> : null}
        {order.money ? (
          <Fact
            label="You receive"
            value={`${gbp(order.money.net_pence)} after Stripe's ${gbp(order.money.fee_pence)} fee, can be paid out from ${day(londonDateOf(order.money.available_on))}`}
          />
        ) : null}
        {order.refunded_pence > 0 ? <Fact label="Refunded" value={gbp(order.refunded_pence)} /> : null}
      </dl>
      <div className="mt-1">
        <Contact email={order.customer.email} phone={order.customer.phone} />
      </div>
    </Card>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap gap-x-2">
      <dt className="text-fg2">{label}:</dt>
      <dd className="min-w-0 font-semibold [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}
