"use client";

import { useState } from "react";
import { Card, EmptyCopy, Notice, Pill, Segmented, StatusPill } from "@/components/organisations/ui";
import WebsiteOrders, { Contact, Unread, when } from "@/components/organisations/WebsiteOrders";
import { errorMessage } from "@/lib/organisations/call";
import { requestJson } from "@/lib/organisations/http";
import type { SiteEnquiriesResponse, SiteEnquiry, SiteOrdersResponse } from "@/lib/organisations/site-inbox";

/** Messages and orders from the school's own website. Null for a half that could not be read. */
export default function WebsiteInbox({ enquiries, orders }: { enquiries: SiteEnquiriesResponse | null; orders: SiteOrdersResponse | null }) {
  const [tab, setTab] = useState<"enquiries" | "orders">("enquiries");
  const [list, setList] = useState<SiteEnquiry[]>(enquiries?.enquiries ?? []);
  const waiting = list.filter((e) => !e.handled_at);
  const handled = list.filter((e) => e.handled_at);

  return (
    <div className="space-y-6">
      <Segmented
        label="What to show"
        value={tab}
        onChange={setTab}
        options={[
          { value: "enquiries", label: waiting.length ? `Enquiries (${waiting.length} waiting)` : "Enquiries" },
          { value: "orders", label: orders?.orders.length ? `Orders (${orders.orders.length}${orders.more ? "+" : ""})` : "Orders" },
        ]}
      />
      {tab === "enquiries" ? (
        <Enquiries
          failed={!enquiries}
          more={Boolean(enquiries?.more)}
          waiting={waiting}
          handled={handled}
          onChange={(next) => setList((all) => all.map((e) => (e.id === next.id ? next : e)))}
        />
      ) : (
        <WebsiteOrders data={orders} refunds="To refund an order, open it in your Stripe dashboard." />
      )}
    </div>
  );
}

function Enquiries({
  failed,
  more,
  waiting,
  handled,
  onChange,
}: {
  failed: boolean;
  more: boolean;
  waiting: SiteEnquiry[];
  handled: SiteEnquiry[];
  onChange: (next: SiteEnquiry) => void;
}) {
  if (failed) return <Unread what="enquiries" />;
  if (!waiting.length && !handled.length) {
    return (
      <Card as="div">
        <EmptyCopy icon="message" title="No enquiries yet" body="When someone sends a message from your website, it appears here." />
      </Card>
    );
  }
  return (
    <div className="space-y-8">
      <section aria-labelledby="waiting-heading">
        <h2 id="waiting-heading" className="font-heading text-xl leading-tight tracking-[-0.02em]">
          Waiting for a reply {waiting.length ? <span className="text-fg2">({waiting.length})</span> : null}
        </h2>
        {waiting.length ? (
          <ul className="mt-3 space-y-3">
            {waiting.map((e) => (
              <li key={e.id}>
                <EnquiryCard enquiry={e} onChange={onChange} />
              </li>
            ))}
          </ul>
        ) : (
          <Card as="div" className="mt-3">
            <p className="px-4 py-6 text-center text-[15px] leading-[21px] text-fg2">Nothing waiting. You have dealt with every enquiry.</p>
          </Card>
        )}
      </section>
      {handled.length ? (
        <section aria-labelledby="handled-heading">
          <h2 id="handled-heading" className="font-heading text-xl leading-tight tracking-[-0.02em]">Dealt with</h2>
          <ul className="mt-3 space-y-3">
            {handled.map((e) => (
              <li key={e.id}>
                <EnquiryCard enquiry={e} onChange={onChange} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {more ? <p className="text-sm leading-5 text-fg2">Older enquiries are not shown here. Ask Newdryve if you need one.</p> : null}
    </div>
  );
}

function EnquiryCard({ enquiry, onChange }: { enquiry: SiteEnquiry; onChange: (next: SiteEnquiry) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = Boolean(enquiry.handled_at);

  async function mark() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { enquiry: next } = await requestJson<{ enquiry: SiteEnquiry }>(
        `/organisations/api/desk/site/enquiries/${enquiry.id}`,
        { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ handled: !done }) },
        "Could not save that. Try again."
      );
      // The card moves to the other list, so this one is gone after it.
      onChange(next);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Card as="article" aria-label={`Enquiry from ${enquiry.name}`} tone={done ? "plain" : "white"}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-[21px] [overflow-wrap:anywhere]">{enquiry.name}</h3>
          <p className="mt-0.5 text-sm leading-5 text-fg2">
            {when(enquiry.created_at)}
            {enquiry.postcode ? ` · ${enquiry.postcode}` : ""}
          </p>
        </div>
        {enquiry.topic ? <StatusPill label={enquiry.topic} tone="pink" title={enquiry.topic} /> : null}
      </div>
      <p className="mt-3 whitespace-pre-line text-[15px] leading-[22px] [overflow-wrap:anywhere]">{enquiry.message}</p>
      <div className="mt-2">
        <Contact email={enquiry.email} phone={enquiry.phone} />
      </div>
      {enquiry.page ? <p className="text-sm leading-5 text-fg2 [overflow-wrap:anywhere]">Sent from {enquiry.page}</p> : null}
      {!enquiry.emailed && !done ? (
        <Notice tone="amber" icon="alert" className="mt-3">
          <p>This one was not emailed to your office, so it is only here.</p>
        </Notice>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Pill variant={done ? "outline" : "secondary"} small busy={busy} disabled={busy} onClick={() => void mark()}>
          {done ? "Move back to waiting" : "Mark as dealt with"}
        </Pill>
        {done ? (
          <p className="text-sm leading-5 text-fg2">
            Dealt with{enquiry.handled_by ? ` by ${enquiry.handled_by.name}` : ""}, {when(enquiry.handled_at!)}
          </p>
        ) : null}
      </div>
      {error ? <p role="alert" className="mt-2 text-sm text-red-ink">{error}</p> : null}
    </Card>
  );
}
