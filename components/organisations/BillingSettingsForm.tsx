"use client";

import { useState } from "react";
import type { BillingResponse } from "@/lib/organisations/types";
import InvoicesHeldNotice from "@/components/organisations/InvoicesHeldNotice";
import { describeFeeTerms, feeModeLabel, invoiceHoldReason, isLegacyFeeMode } from "@/lib/organisations/fees";
import { longDate, sortCode as formatSortCode } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import { Card, Field, Notice, Pill, Select, StatusPill } from "@/components/organisations/ui";

/** A textarea drawn as the kit's Field: the primitives have no multi-line field. */
const TEXTAREA =
  "w-full resize-none rounded-field border-[1.5px] border-line bg-card px-4 py-3 text-base text-fg1 focus-visible:border-fg1 disabled:opacity-55";

/**
 * What a school charges its instructors, and where they pay it.
 *
 * The fee terms are set by Newdryve when it onboards the school, so they are
 * shown here read-only; the school edits only its own bank and invoice
 * details. The save sends only those fields — the API refuses a change to the
 * terms with 403 fee_terms_managed_by_newdryve.
 */
export default function BillingSettingsForm({ data }: { data: BillingResponse }) {
  return (
    <div className="space-y-6">
      {data.organisations.map((org) => (
        <OrganisationBilling key={org.id} org={org} showName={data.organisations.length > 1} />
      ))}
    </div>
  );
}

function OrganisationBilling({ org, showName }: { org: BillingResponse["organisations"][number]; showName: boolean }) {
  const b = org.billing;
  const [terms, setTerms] = useState(String(b.payment_terms_days));
  const [accountName, setAccountName] = useState(b.bank_account_name ?? "");
  const [sortCode, setSortCode] = useState(formatSortCode(b.bank_sort_code));
  const [accountNumber, setAccountNumber] = useState(b.bank_account_number ?? "");
  const [fromName, setFromName] = useState(b.invoice_from_name ?? org.legal_name ?? org.name);
  const [fromAddress, setFromAddress] = useState(b.invoice_from_address ?? "");
  const [notes, setNotes] = useState(b.invoice_notes ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const invoicesOff = b.fee_mode === "off";
  // The bank details as last saved: the hold lifts only once they are stored.
  const [savedBank, setSavedBank] = useState({
    bank_account_name: b.bank_account_name,
    bank_sort_code: b.bank_sort_code,
    bank_account_number: b.bank_account_number,
  });
  const [heldByApi, setHeldByApi] = useState(org.invoices_held);
  const held = invoiceHoldReason({ invoices_held: heldByApi, billing: { ...b, ...savedBank } }) !== null;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    // The school's own fields only. Fee terms are Newdryve's and never sent.
    const body = {
      organisation_id: org.id,
      payment_terms_days: Number(terms) || 7,
      bank_account_name: accountName.trim() || null,
      bank_sort_code: sortCode.trim() || null,
      bank_account_number: accountNumber.trim() || null,
      invoice_from_name: fromName.trim() || null,
      invoice_from_address: fromAddress.trim() || null,
      invoice_notes: notes.trim() || null,
    };
    try {
      const res = await fetch("/organisations/api/billing", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await readJson(res);
      if (!res.ok) {
        const error = apiError(json, res.status, "Could not save.");
        throw new Error(
          error.code === "fee_terms_managed_by_newdryve"
            ? "Your fee terms are set by Newdryve and can't be changed here. Contact us to change them."
            : error.message
        );
      }
      setSavedBank({
        bank_account_name: body.bank_account_name,
        bank_sort_code: body.bank_sort_code,
        bank_account_number: body.bank_account_number,
      });
      // Worked out from what was saved from here on.
      setHeldByApi(undefined);
      setMessage({
        ok: true,
        text: invoicesOff
          ? "Saved. Invoices start once Newdryve sets your fee terms."
          : invoiceHoldReason({ billing: { ...b, ...body } })
            ? "Saved. Invoices stay on hold until you add your bank details."
            : "Saved. Invoices will use these details from next Monday.",
      });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="div">
      <form onSubmit={save}>
        {showName ? <h2 className="mb-4 font-heading text-2xl leading-tight tracking-[-0.02em]">{org.name}</h2> : null}
        {held ? (
          <div className="mb-5">
            <InvoicesHeldNotice organisationId={org.id} onSettingsPage />
          </div>
        ) : null}

        <section aria-labelledby={`fees-${org.id}`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 id={`fees-${org.id}`} className="font-heading text-xl leading-tight tracking-[-0.02em]">
              What instructors pay you
            </h3>
            <StatusPill label="Set by Newdryve" tone="grey" />
          </div>
          <Card as="div" tone="grey" radius="tile" pad="p-4" className="mt-3">
            <p className="text-base font-semibold">{feeModeLabel(b.fee_mode)}</p>
            <p className="mt-1 text-[15px] leading-[21px] text-fg2">{describeFeeTerms(b, "school")}</p>
            {isLegacyFeeMode(b.fee_mode) ? (
              <p className="mt-2 text-sm text-fg2">
                These are your earlier terms. They still apply until Newdryve sets new ones with you.
              </p>
            ) : null}
            {b.fee_terms_set_at ? <p className="mt-2 text-sm text-fg3">Set on {longDate(b.fee_terms_set_at)}.</p> : null}
          </Card>
          <p className="mt-2 text-sm leading-5 text-fg2">
            Newdryve agrees these terms with you when you join. To change them, contact us.
          </p>

          <Select label="Pay within" value={terms} onChange={(e) => setTerms(e.target.value)} className="mt-4 max-w-xs">
            {[3, 7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {d} days
              </option>
            ))}
          </Select>
        </section>

        <div className="mt-6 border-t-[1.5px] border-line pt-5">
          <fieldset id={`bank-${org.id}`} className="scroll-mt-24">
            <legend className="font-heading text-xl leading-tight tracking-[-0.02em]">Your bank details</legend>
            <p className="mt-1 text-[15px] leading-[21px] text-fg2">
              Printed on every invoice so instructors can pay you by bank transfer.
              {invoicesOff ? null : " Invoices are held until all three are filled in."}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label="Account name" value={accountName} onChange={(e) => setAccountName(e.target.value)} autoComplete="off" />
              <Field
                label="Sort code"
                value={sortCode}
                onChange={(e) => setSortCode(e.target.value)}
                inputMode="numeric"
                placeholder="12-34-56"
                autoComplete="off"
              />
              <Field
                label="Account number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                inputMode="numeric"
                placeholder="12345678"
                autoComplete="off"
              />
            </div>
          </fieldset>
        </div>

        <div className="mt-6 border-t-[1.5px] border-line pt-5">
          <fieldset>
            <legend className="font-heading text-xl leading-tight tracking-[-0.02em]">On the invoice</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Invoice from" value={fromName} onChange={(e) => setFromName(e.target.value)} />
              <div className="space-y-1.5 sm:row-span-2">
                <label htmlFor={`address-${org.id}`} className="block text-[15px] font-semibold">
                  Address<span className="font-normal text-fg2"> (optional)</span>
                </label>
                <textarea
                  id={`address-${org.id}`}
                  value={fromAddress}
                  onChange={(e) => setFromAddress(e.target.value)}
                  rows={4}
                  className={TEXTAREA}
                />
              </div>
              <Field
                label="Note on every invoice"
                optional
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Thank you for teaching with us."
              />
            </div>
          </fieldset>
        </div>

        {message ? (
          message.ok ? (
            <Notice tone="mint" icon="check" role="status" className="mt-5">
              {message.text}
            </Notice>
          ) : (
            <Notice tone="red" icon="alert" className="mt-5">
              {message.text}
            </Notice>
          )
        ) : null}
        <Pill type="submit" busy={busy} disabled={busy} className="mt-5 w-full sm:w-auto">
          {busy ? "Saving…" : "Save bank and invoice details"}
        </Pill>
      </form>
    </Card>
  );
}
