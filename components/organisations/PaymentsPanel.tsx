"use client";

import { useState } from "react";
import { apiError, readJson } from "@/lib/organisations/http";
import { paymentsSummary, type SchoolPayments } from "@/lib/organisations/payments";
import { Card, Notice, Pill, StatusPill } from "@/components/organisations/ui";

export interface SchoolPaymentsRow {
  id: string;
  name: string;
  /** Null when the status could not be read; the panel then says so instead of guessing. */
  payments: SchoolPayments | null;
  error?: string | null;
}

function SchoolPaymentsCard({ school, showName }: { school: SchoolPaymentsRow; showName: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openStripe() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/organisations/api/payments/onboard", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ organisation_id: school.id }),
      });
      const json = await readJson(res);
      if (!res.ok) throw new Error(apiError(json, res.status, "Stripe setup could not be opened. Please try again.").message);
      const url = (json as { url?: string } | null)?.url;
      if (!url) throw new Error("Stripe setup could not be opened. Please try again.");
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stripe setup could not be opened. Please try again.");
      setBusy(false);
    }
  }

  if (!school.payments) {
    return (
      <Notice tone="red" title={showName ? school.name : "Payments"}>
        {school.error ?? "Your school's Stripe status could not be read. Refresh to try again."}
      </Notice>
    );
  }
  const summary = paymentsSummary(school.payments);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        {showName ? <h3 className="font-heading text-xl leading-tight tracking-[-0.02em]">{school.name}</h3> : null}
        <StatusPill label={summary.label} tone={summary.tone} />
      </div>
      <p className="mt-3 max-w-3xl text-[15px] leading-[22px] text-fg2">{summary.body}</p>
      {summary.action ? (
        <div className="mt-4">
          <Pill onClick={openStripe} busy={busy}>
            {summary.action}
          </Pill>
        </div>
      ) : null}
      {error ? (
        <Notice tone="red" className="mt-4" role="alert">
          {error}
        </Notice>
      ) : null}
    </Card>
  );
}

/**
 * The school's own Stripe account (Newdryve organisations contract, "The
 * school's own Stripe account"). Opens Stripe's hosted setup; Stripe sends
 * the admin back here when they finish or the link expires.
 */
export default function PaymentsPanel({ schools, asPage = false }: { schools: SchoolPaymentsRow[]; asPage?: boolean }) {
  return (
    <section id="payments" aria-labelledby="payments-title" className={asPage ? undefined : "mt-8"}>
      {asPage ? (
        <h1 id="payments-title" className="font-heading text-[28px] leading-tight tracking-[-0.02em]">
          Payments to your school
        </h1>
      ) : (
        <h2 id="payments-title" className="font-heading text-2xl leading-tight tracking-[-0.02em]">
          Payments to your school
        </h2>
      )}
      <p className="mt-2 max-w-3xl text-[15px] leading-[22px] text-fg2">
        Stripe asks for your business details, a director&rsquo;s identity and the bank account to pay into. You enter
        these on Stripe&rsquo;s own pages; Newdryve never sees your bank details.
      </p>
      <div className="mt-4 space-y-4">
        {schools.map((school) => (
          <SchoolPaymentsCard key={school.id} school={school} showName={schools.length > 1} />
        ))}
      </div>
    </section>
  );
}
