"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ApplicationStatus, InstructorApplication } from "@/lib/ops/instructors";
import { dayLabel } from "@/components/ops/format";
import { Card, CardHeader, Checkbox, Dialog, Field, KV, Notice, Pill, Select, StatusPill, TextArea, type StatusTone } from "@/components/organisations/ui";

type CardAction =
  | "approve"
  | "reject"
  | "reinstate"
  | "update_verification"
  | "resend_activation"
  | "update_listing";

/**
 * Actions after which the instructor stays on the same tab. Everything else
 * moves the row to another tab, so its card unmounts on refresh and keeping
 * the button busy until then is what stops a second click.
 */
const STAYS_ON_TAB: ReadonlySet<CardAction> = new Set([
  "update_verification",
  "resend_activation",
  "update_listing",
]);

/**
 * Subscription states Stripe has stopped collecting on, for which the API's
 * resend-activation sends an approved instructor a "restart your membership"
 * link. Mirrors LAPSED_SUBSCRIPTION_STATUSES in the API. past_due is not here:
 * Stripe is still retrying it, and a second Checkout would double-bill.
 */
const LAPSED_SUBSCRIPTION = new Set(["none", "canceled", "unpaid", "incomplete", "incomplete_expired", "paused"]);

/**
 * Founder-facing approve / reject / reinstate for instructor applications.
 *
 * Every action posts to /ops/api/instructors/[id], which re-verifies the
 * founder session server-side before calling the live API. Nothing here talks
 * to the product database directly.
 */
export default function InstructorApprovals({
  applications,
  status,
}: {
  applications: InstructorApplication[];
  status: ApplicationStatus;
}) {
  return (
    <div className="space-y-4">
      {applications.map((application) => (
        <ApplicationCard key={application.id} application={application} status={status} />
      ))}
    </div>
  );
}

function ApplicationCard({
  application,
  status,
}: {
  application: InstructorApplication;
  status: ApplicationStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  /** The last action that succeeded on a row that stays put, shown briefly. */
  const [done, setDone] = useState<CardAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [approvalStep, setApprovalStep] = useState<0 | 1 | 2>(0);
  const [monthlyAmount, setMonthlyAmount] = useState("29.00");
  const [trialMonths, setTrialMonths] = useState(0);
  const [trialSource, setTrialSource] = useState<"word_of_mouth" | "referral" | "other" | "">("");
  const [trialNote, setTrialNote] = useState("");
  const [freeForever, setFreeForever] = useState(false);

  const [adiVerified, setAdiVerified] = useState(application.adi_verified);
  const [verificationMethod, setVerificationMethod] = useState<"govuk_directory" | "dvsa_contact" | "">(
    application.adi_verification_method || ""
  );
  const [verificationNote, setVerificationNote] = useState(application.adi_verification_note || "");
  const [badgeExpiry, setBadgeExpiry] = useState(application.adi_badge_expires_on || "");
  const [permissionConfirmed, setPermissionConfirmed] = useState(
    Boolean(application.dvsa_verification_consent_at)
  );
  const [rechecking, setRechecking] = useState(false);
  const [listNow, setListNow] = useState(true);

  const name = application.profiles?.display_name || "Unnamed applicant";
  const email = application.profiles?.email || "No email";
  const phone = application.profiles?.phone_e164;
  const areas = application.service_areas ?? [];
  const verificationPermission = Boolean(application.dvsa_verification_consent_at);
  const badgeCurrent = Boolean(badgeExpiry && badgeExpiry >= new Date().toISOString().slice(0, 10));
  const verificationReady = permissionConfirmed && badgeCurrent && adiVerified && Boolean(verificationMethod);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(null), 4000);
    return () => clearTimeout(timer);
  }, [done]);

  async function act(action: CardAction, extra: Record<string, unknown> = {}) {
    setBusy(action);
    setDone(null);
    setError(null);
    try {
      const res = await fetch(`/ops/api/instructors/${application.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || "That didn't work. Try again.");
      if (STAYS_ON_TAB.has(action)) {
        setBusy(null);
        setDone(action);
        if (action === "update_verification") setRechecking(false);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Try again.");
      setBusy(null);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const expiryField = (
    <Field label="Badge expiry" type="date" min={today} value={badgeExpiry} onChange={(event) => setBadgeExpiry(event.target.value)} />
  );
  const methodField = (
    <Select
      label="How you checked"
      value={verificationMethod}
      onChange={(event) => setVerificationMethod(event.target.value as typeof verificationMethod)}
    >
      <option value="">Choose after checking</option>
      <option value="govuk_directory">GOV.UK instructor directory</option>
      <option value="dvsa_contact">Confirmed directly with DVSA</option>
    </Select>
  );
  const noteField = (
    <Field
      label="Note"
      optional
      value={verificationNote}
      maxLength={500}
      onChange={(event) => setVerificationNote(event.target.value)}
      placeholder="Match details or DVSA reference"
    />
  );
  const permissionBox = verificationPermission ? null : (
    <Checkbox
      label="I have their written permission to check with DVSA"
      checked={permissionConfirmed}
      onChange={(event) => setPermissionConfirmed(event.target.checked)}
    />
  );
  const errorNotice = error ? (
    <Notice tone="red" icon="alert">
      {error}
    </Notice>
  ) : null;

  // Badge expiry can be corrected for any approved instructor, including one
  // still waiting on membership setup; the API route accepts every status.
  const recheckButton = (
    <Pill
      small
      variant="secondary"
      onClick={() => {
        setError(null);
        setAdiVerified(true);
        setRechecking(true);
      }}
    >
      {application.adi_verified ? "Record a new DVSA check" : "Record a DVSA check"}
    </Pill>
  );

  const subscriptionStatus = application.tenants?.subscription_status || "none";
  const membershipComped = Boolean(application.tenants?.subscription_comped_forever);
  const membershipLapsed = !membershipComped && LAPSED_SUBSCRIPTION.has(subscriptionStatus);
  const membershipOverdue = !membershipComped && subscriptionStatus === "past_due";

  // Approval can hold the listing back; this is the way to release it later
  // (or to take a live listing down).
  const listingButton = application.listing_approved ? (
    <Pill
      small
      variant="danger"
      disabled={busy !== null}
      onClick={() => {
        if (window.confirm("Withdraw listing approval? They are unlisted now and must be approved and review their listing again.")) {
          void act("update_listing", { listing_approved: false });
        }
      }}
    >
      {busy === "update_listing" ? "Saving…" : "Withdraw listing approval"}
    </Pill>
  ) : (
    <Pill small disabled={busy !== null} onClick={() => void act("update_listing", { listing_approved: true })}>
      {busy === "update_listing" ? "Saving…" : "Approve listing"}
    </Pill>
  );

  const savedLine =
    done === "update_verification" ? "DVSA check saved" : done === "update_listing" ? "Listing saved" : done === "resend_activation" ? "Email sent" : null;
  const badge = STATUS[application.status] ?? { label: application.status, tone: "grey" as const };
  const amountPence = Math.round(Number(monthlyAmount) * 100);
  const termsReady = freeForever || (Number.isFinite(amountPence) && amountPence >= 100 && (trialMonths === 0 || Boolean(trialSource)));

  return (
    <Card as="article">
      <CardHeader title={name} action={<StatusPill label={badge.label} tone={badge.tone} />} />
      <p className="mt-1 text-[15px] leading-[22px] text-fg2">
        {email}
        {phone ? ` · ${phone}` : ""}
        <br />
        {areas.length ? areas.join(", ") : "No areas given"} · {formatPrice(application.price_per_hour_pence)} an hour ·{" "}
        {(application.transmissions ?? []).join(" and ") || "no transmission set"}
      </p>

      <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
        {application.applied_at ? <KV label="Applied" value={dayLabel(application.applied_at)} /> : null}
        <KV label="ADI number" value={application.adi_number || "Not given"} />
        <KV label="Badge expires" value={dayLabel(application.adi_badge_expires_on)} />
        <KV label="Permission to check with DVSA" value={verificationPermission ? "Given" : "Missing"} />
        <KV label="Trading as" value={application.tenants?.display_name || "Not given"} />
        <KV label="Car" value={[application.car_make, application.car_model, application.car_color].filter(Boolean).join(" ") || "Not given"} />
        <KV label="Specialisms" value={(application.specialisms ?? []).join(", ") || "None"} />
      </div>

      {application.bio ? <p className="whitespace-pre-wrap border-t-[1.5px] border-line pt-3 text-[15px] leading-[22px] text-fg2">{application.bio}</p> : null}

      {application.application_notes ? (
        <Notice tone="grey" icon="message" title="Their notes" className="mt-3">
          <p className="whitespace-pre-wrap">{application.application_notes}</p>
        </Notice>
      ) : null}

      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        {application.documents.adi.uploaded && application.documents.adi.url ? (
          <OutLink href={application.documents.adi.url}>View their badge photo</OutLink>
        ) : null}
        <OutLink href="https://www.gov.uk/find-driving-schools-and-lessons">Check the GOV.UK directory</OutLink>
      </div>

      {status === "pending" ? (
        <div className="mt-3 space-y-4 border-t-[1.5px] border-line pt-4">
          {!verificationPermission || !badgeCurrent ? (
            <Notice tone="amber" icon="alert">
              {!verificationPermission
                ? "They have not given permission to contact DVSA. Get it in writing before approving."
                : "Their badge expiry is missing or has passed. Confirm it is renewed before approving."}
            </Notice>
          ) : null}
          <div className="grid gap-5 md:grid-cols-3">
            {expiryField}
            {methodField}
            {noteField}
          </div>
          <div>
            {permissionBox}
            <Checkbox label="Their DVSA registration is current" checked={adiVerified} onChange={(event) => setAdiVerified(event.target.checked)} />
            <Checkbox
              label="Approve their listing too"
              hint="It goes live once they finish setup and confirm their details"
              checked={listNow}
              onChange={(event) => setListNow(event.target.checked)}
            />
          </div>
          <div>
            <div className="flex flex-wrap gap-2">
              <Pill
                small
                disabled={busy !== null || !verificationReady}
                onClick={() => {
                  setError(null);
                  setApprovalStep(1);
                }}
              >
                Approve
              </Pill>
              <Pill
                small
                variant="danger"
                disabled={busy !== null}
                onClick={() => {
                  setError(null);
                  setRejecting(true);
                }}
              >
                Reject
              </Pill>
            </div>
            {!verificationReady ? <p className="mt-2 text-sm text-fg2">Complete the DVSA check above to approve</p> : null}
          </div>
        </div>
      ) : null}

      {status === "rejected" ? (
        <div className="mt-3 space-y-3 border-t-[1.5px] border-line pt-4">
          {application.rejection_reason ? <p className="text-[15px] text-fg2">Reason given: {application.rejection_reason}</p> : null}
          <Pill small variant="secondary" disabled={busy !== null} onClick={() => act("reinstate")}>
            {busy === "reinstate" ? "Reinstating…" : "Move back to pending"}
          </Pill>
        </div>
      ) : null}

      {status === "active" ? (
        <div className="mt-3 border-t-[1.5px] border-line pt-1">
          <KV
            first
            label="Approved"
            value={`${application.approved_at ? dayLabel(application.approved_at) : "Yes"}${application.approved_by_email ? ` by ${application.approved_by_email}` : ""}`}
          />
          <KV
            label="Listing"
            value={application.is_listed ? "Live" : application.listing_approved ? "Approved, waiting for them to finish setup" : "Held until you approve it"}
          />
          <KV
            label="Membership"
            value={
              membershipComped
                ? "Free forever"
                : membershipLapsed
                  ? `Lapsed (${subscriptionStatus === "none" ? "no subscription" : subscriptionStatus.replaceAll("_", " ")})`
                  : membershipOverdue
                    ? "Payment overdue"
                    : subscriptionStatus.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())
            }
          />
          <KV
            label="DVSA check"
            value={
              application.adi_verified
                ? `${application.adi_verified_at ? dayLabel(application.adi_verified_at) : "Done"}, next due ${dayLabel(application.adi_recheck_due_on)}`
                : "Needed before the verified badge shows"
            }
          />
          {membershipOverdue ? (
            <Notice tone="amber" icon="card" className="mt-3">
              Stripe is still retrying. Ask them to update their card rather than sending a new link.
            </Notice>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {listingButton}
            {membershipLapsed ? (
              <Pill small variant="secondary" disabled={busy !== null} onClick={() => void act("resend_activation")}>
                {busy === "resend_activation" ? "Sending…" : "Email a restart link"}
              </Pill>
            ) : null}
            {recheckButton}
          </div>
        </div>
      ) : null}

      {status === "payment_pending" ? (
        <div className="mt-3 space-y-3 border-t-[1.5px] border-line pt-4">
          <Notice tone="amber" icon="clock" title="Waiting for them to set up membership">
            Approved{application.approved_at ? ` ${dayLabel(application.approved_at)}` : ""}.
            {application.tenants
              ? ` ${formatPrice(application.tenants.subscription_monthly_amount_pence)} a month${
                  application.tenants.subscription_trial_months
                    ? ` after a ${application.tenants.subscription_trial_months}-month trial. If they set up today, the first charge is about ${estimatedFirstChargeDate(application.tenants.subscription_trial_months)}`
                    : ""
                }.`
              : ""}{" "}
            {application.listing_approved ? "Their listing goes live once they finish setup." : "Their listing is held until you approve it."}
          </Notice>
          <div className="flex flex-wrap gap-2">
            {listingButton}
            <Pill small variant="secondary" disabled={busy !== null} onClick={() => act("resend_activation")}>
              {busy === "resend_activation" ? "Sending…" : "Resend payment email"}
            </Pill>
            {recheckButton}
          </div>
        </div>
      ) : null}

      {savedLine ? (
        <p role="status" className="mt-3 text-[15px] font-semibold">
          {savedLine}
        </p>
      ) : null}
      {error && !rechecking && !rejecting && approvalStep === 0 ? <div className="mt-3">{errorNotice}</div> : null}

      {rechecking ? (
        <Dialog label={`DVSA check for ${name}`} onClose={() => (busy ? undefined : setRechecking(false))}>
          <DialogTitle>DVSA check for {name}</DialogTitle>
          <div className="mt-5 space-y-5">
            {expiryField}
            {methodField}
            {noteField}
            {permissionBox}
            {errorNotice}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Pill variant="secondary" disabled={busy !== null} onClick={() => setRechecking(false)}>
              Cancel
            </Pill>
            <Pill
              disabled={busy !== null || !permissionConfirmed || !badgeCurrent || !verificationMethod}
              onClick={() =>
                act("update_verification", {
                  adi_verified: true,
                  adi_badge_expires_on: badgeExpiry,
                  dvsa_verification_consent_confirmed: permissionConfirmed,
                  adi_verification_method: verificationMethod,
                  adi_verification_note: verificationNote.trim() || null,
                })
              }
            >
              {busy === "update_verification" ? "Saving…" : "Save check"}
            </Pill>
          </div>
        </Dialog>
      ) : null}

      {rejecting ? (
        <Dialog label={`Reject ${name}`} onClose={() => (busy ? undefined : setRejecting(false))}>
          <DialogTitle>Reject {name}?</DialogTitle>
          <div className="mt-5 space-y-5">
            <TextArea label="Reason" optional value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} help="Included in their email, if rejection emails are on" />
            {errorNotice}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Pill variant="secondary" disabled={busy !== null} onClick={() => setRejecting(false)}>
              Cancel
            </Pill>
            <Pill variant="danger" disabled={busy !== null} onClick={() => act("reject", { reason })}>
              {busy === "reject" ? "Rejecting…" : "Reject"}
            </Pill>
          </div>
        </Dialog>
      ) : null}

      {approvalStep > 0 ? (
        <Dialog label={`Approve ${name}`} onClose={() => (busy ? undefined : setApprovalStep(0))}>
          <p className="text-sm text-fg2">Step {approvalStep} of 2</p>
          <DialogTitle>{approvalStep === 1 ? "Membership terms" : `Approve ${name}?`}</DialogTitle>

          {approvalStep === 1 ? (
            <div className="mt-5 space-y-5">
              <Checkbox
                label="Free forever"
                hint="No card, no payment link and no monthly fee, ever"
                checked={freeForever}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setFreeForever(checked);
                  if (checked) {
                    setTrialMonths(0);
                    setTrialSource("");
                    setTrialNote("");
                  }
                }}
              />
              <Field
                label="Monthly amount (£)"
                type="number"
                min="1"
                max="1000"
                step="0.01"
                value={monthlyAmount}
                onChange={(event) => setMonthlyAmount(event.target.value)}
                disabled={freeForever}
              />
              <Select
                label="Free trial"
                value={trialMonths}
                disabled={freeForever}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setTrialMonths(next);
                  if (next === 0) {
                    setTrialSource("");
                    setTrialNote("");
                  }
                }}
              >
                <option value={0}>No trial</option>
                <option value={1}>1 month</option>
                <option value={2}>2 months</option>
                <option value={3}>3 months</option>
              </Select>
              {!freeForever && trialMonths > 0 ? (
                <>
                  <Select label="Why they get a trial" value={trialSource} onChange={(event) => setTrialSource(event.target.value as typeof trialSource)}>
                    <option value="">Choose a reason</option>
                    <option value="word_of_mouth">Word of mouth</option>
                    <option value="referral">Referral</option>
                    <option value="other">Other</option>
                  </Select>
                  <Field
                    label="Trial note"
                    optional
                    value={trialNote}
                    maxLength={500}
                    onChange={(event) => setTrialNote(event.target.value)}
                    placeholder="Who referred them or what was agreed"
                  />
                </>
              ) : null}
              <div className="flex justify-end gap-2">
                <Pill variant="secondary" onClick={() => setApprovalStep(0)}>
                  Cancel
                </Pill>
                <Pill disabled={!termsReady} onClick={() => setApprovalStep(2)}>
                  Review
                </Pill>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <KV first label="DVSA check" value={verificationMethod === "govuk_directory" ? "GOV.UK directory" : "Direct with DVSA"} />
                <KV label="Monthly price" value={freeForever ? "Free forever" : formatPrice(amountPence)} />
                {freeForever ? null : (
                  <KV label="Trial" value={trialMonths ? `${trialMonths} month${trialMonths === 1 ? "" : "s"} (${trialSource.replaceAll("_", " ")})` : "None"} />
                )}
                <KV label="Listing" value={listNow ? "Live after they review it" : "Held for later"} />
                <KV
                  label="First charge"
                  value={freeForever ? "Never" : trialMonths > 0 ? `About ${estimatedFirstChargeDate(trialMonths)}` : "When Stripe setup is done"}
                />
              </div>
              <Notice tone="grey">
                {freeForever
                  ? "This records your DVSA check, deletes their badge photo, unlocks the account now and emails them that the fee is waived."
                  : "This records your DVSA check, deletes their badge photo and emails a Stripe setup link. The account unlocks once Stripe confirms."}
              </Notice>
              {errorNotice}
              <div className="flex justify-end gap-2">
                <Pill variant="secondary" disabled={busy !== null} onClick={() => setApprovalStep(1)}>
                  Back
                </Pill>
                <Pill
                  disabled={busy !== null}
                  onClick={() =>
                    act("approve", {
                      adi_verified: adiVerified,
                      adi_badge_expires_on: badgeExpiry,
                      dvsa_verification_consent_confirmed: permissionConfirmed,
                      adi_verification_method: verificationMethod,
                      adi_verification_note: verificationNote.trim() || null,
                      is_listed: listNow,
                      monthly_amount_pence: amountPence,
                      trial_months: trialMonths,
                      trial_source: trialSource || null,
                      trial_note: trialNote.trim() || null,
                      free_forever: freeForever,
                    })
                  }
                >
                  {busy === "approve" ? "Approving…" : "Approve and send email"}
                </Pill>
              </div>
            </div>
          )}
        </Dialog>
      ) : null}
    </Card>
  );
}

const STATUS: Record<string, { label: string; tone: StatusTone }> = {
  pending: { label: "Pending", tone: "pink" },
  payment_pending: { label: "Awaiting payment", tone: "amber" },
  active: { label: "Approved", tone: "mint" },
  rejected: { label: "Rejected", tone: "grey" },
};

function DialogTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">{children}</h2>;
}

function OutLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-[15px] font-semibold underline underline-offset-4">
      {children}
    </a>
  );
}

function formatPrice(pence: number): string {
  return `£${(pence / 100).toFixed(2).replace(/\.00$/, "")}`;
}

function estimatedFirstChargeDate(months: number): string {
  const start = new Date();
  const targetMonthIndex = start.getUTCMonth() + months;
  const targetYear = start.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const targetMonth = targetMonthIndex % 12;
  const targetDay = Math.min(
    start.getUTCDate(),
    new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate()
  );
  const end = new Date(start.getTime());
  end.setUTCFullYear(targetYear, targetMonth, targetDay);
  return end.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  });
}
