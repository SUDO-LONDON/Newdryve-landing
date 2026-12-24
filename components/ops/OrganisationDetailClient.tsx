"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FeeTermsFields, {
  FeeTermsSummary,
  draftFromFeeTerms,
  feeTermsErrorMessage,
  feeTermsInputFromDraft,
  type FeeTermsDraft,
} from "@/components/ops/FeeTermsFields";
import ListingFields from "@/components/ops/ListingFields";
import PromotionsPanel from "@/components/organisations/PromotionsPanel";
import RemoveMemberButton from "@/components/organisations/RemoveMemberButton";
import { longDate } from "@/lib/organisations/format";
import { listingInputFromDraft, type ListingDraft } from "@/lib/organisations/listing";
import type { Promotion } from "@/lib/organisations/promotions";
import {
  formatPence,
  memberRecord90d,
  organisationTotals,
  SEAT_SUBSCRIPTION_STATUSES,
  type OpsOrganisationWithMembers,
  type OrganisationStatus,
} from "@/lib/ops/types";
import { apiError } from "@/lib/organisations/http";
import type { OrganisationAdmin } from "@/lib/ops/organisations";
import {
  BackLink,
  Card,
  CardHeader,
  Choices,
  EmptyCopy,
  Field,
  InfoButton,
  Notice,
  PageHeading,
  Pill,
  Select,
  Stat,
  StatusPill,
  Table,
  Td,
  TextArea,
  type StatusTone,
} from "@/components/organisations/ui";

// A school has no membership and cannot be paused (Newdryve ADR-060): it is
// active or cancelled, stored as `closed`. Its instructors' seats are paused
// one at a time, from the school portal or the app.
const STATUS_COPY: Record<OrganisationStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "mint" },
  closed: { label: "Cancelled", tone: "grey" },
};

/** What a status change does, asked before it is made. */
function statusChangeConfirm(name: string, next: OrganisationStatus): string {
  if (next === "closed") {
    return (
      `Cancel ${name}? Every instructor's seat ends now, as if they had left: the school is told, their invite links stop ` +
      "working and they pay for their own membership again. No fees are raised for any later week. Its admins keep their " +
      "login to read past invoices only. Do this only when the school has asked."
    );
  }
  return `Reactivate ${name}? Its admins get the portal back. Its instructors rejoin with the join code.`;
}

/** The admin form's error, worded from the API's code. */
function adminErrorMessage(code: string | null, message: string): string {
  if (code === "password_required") return "That email has no login yet. Set a temporary password to create one.";
  if (code === "email_in_use") {
    return "That email already has a Newdryve account that is not a school admin login. Use a different email.";
  }
  if (code === "instructor_not_in_school") {
    return "That email belongs to an instructor who isn't in this school. Add them to the school first, then make them an admin.";
  }
  return message;
}

export default function OrganisationDetailClient({
  organisation,
  admins = null,
  promotions,
  promotionsError = null,
}: {
  organisation: OpsOrganisationWithMembers;
  /** Null when the API could not list them (an older API, or a failed read). */
  admins?: OrganisationAdmin[] | null;
  /** The school's intro offers; null when they could not be read, undefined when the page did not ask. */
  promotions?: Promotion[] | null;
  promotionsError?: string | null;
}) {
  const router = useRouter();
  const totals = organisationTotals(organisation.members);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [freshCode, setFreshCode] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState({
    email: "",
    password: "",
    display_name: "",
  });
  const [details, setDetails] = useState({
    name: organisation.name,
    legal_name: organisation.legal_name ?? "",
    contact_name: organisation.contact_name ?? "",
    contact_email: organisation.contact_email ?? "",
    contact_phone: organisation.contact_phone ?? "",
  });

  const [billing, setBilling] = useState({
    billing_mode: organisation.billing_mode ?? "per_instructor",
    seats_purchased: organisation.seats_purchased?.toString() ?? "",
    seat_price_pounds:
      organisation.seat_price_pence != null ? (organisation.seat_price_pence / 100).toFixed(2) : "",
    billing_notes: organisation.billing_notes ?? "",
    subscription_status: organisation.subscription_status ?? "",
  });

  const [feeDraft, setFeeDraft] = useState<FeeTermsDraft>(() => draftFromFeeTerms(organisation.fee_terms));
  const [listing, setListing] = useState<ListingDraft>({
    bio: organisation.bio ?? "",
    logo_url: organisation.logo_url ?? "",
    primary_color: organisation.primary_color ?? "",
  });

  const linkedCount = organisation.members.filter((m) => !m.deleted_at).length;
  const seatsNumber = billing.seats_purchased ? Number.parseInt(billing.seats_purchased, 10) : null;
  const seatPricePenceLive = billing.seat_price_pounds
    ? Math.round(Number.parseFloat(billing.seat_price_pounds) * 100)
    : null;
  const monthlyTotalPence =
    seatsNumber != null && seatPricePenceLive != null && Number.isFinite(seatsNumber) && Number.isFinite(seatPricePenceLive)
      ? seatsNumber * seatPricePenceLive
      : null;

  async function saveBilling(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("billing");
    setError(null);
    setSuccess(null);
    const perSeat = billing.billing_mode === "per_seat";
    // Pounds in the form, pence on the wire. Money is never carried as a
    // float: 29.99 * 100 is 2998.9999999999995, and a rounding slip here is a
    // school's invoice.
    const seatPricePence = perSeat
      ? Math.round(Number.parseFloat(billing.seat_price_pounds || "0") * 100)
      : null;
    const seats = perSeat ? Number.parseInt(billing.seats_purchased || "0", 10) : null;
    if (perSeat && (!Number.isFinite(seatPricePence) || !Number.isFinite(seats))) {
      setBusy(null);
      setError("Enter both a seat count and a price per seat.");
      return;
    }
    try {
      const response = await fetch(`/ops/api/organisations/${organisation.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          billing_mode: billing.billing_mode,
          seats_purchased: seats,
          seat_price_pence: seatPricePence,
          billing_notes: billing.billing_notes.trim() || null,
          // Whether the seats are paid for. Only meaningful per seat.
          ...(perSeat ? { subscription_status: billing.subscription_status || null } : {}),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        organisation?: { subscription_status?: string | null };
      };
      if (!response.ok) throw new Error(body.error || "Could not save billing terms.");
      const wanted = billing.subscription_status || null;
      const recorded = body.organisation?.subscription_status ?? null;
      // An API without PR #511 drops the field without an error.
      if (perSeat && wanted !== (organisation.subscription_status ?? null) && recorded !== wanted) {
        setSuccess(
          "Billing terms saved, but the API did not record the seat subscription status. It needs the Newdryve API update that accepts it."
        );
      } else {
        setSuccess("Billing terms saved.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save billing terms.");
    } finally {
      setBusy(null);
    }
  }

  async function saveFeeTerms(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    const fees = feeTermsInputFromDraft(feeDraft);
    if (!fees.ok) {
      setError(fees.error);
      return;
    }
    setBusy("fees");
    try {
      const response = await fetch(`/ops/api/organisations/${organisation.id}/fee-terms`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(fees.input),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string; details?: unknown };
      if (!response.ok) throw new Error(feeTermsErrorMessage(body, "Could not save the fee terms."));
      setSuccess("Fee terms saved. The next weekly invoices use them; invoices already raised keep their terms.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the fee terms.");
    } finally {
      setBusy(null);
    }
  }

  async function saveListing(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    const input = listingInputFromDraft(listing);
    if (!input.ok) {
      setError(input.error);
      return;
    }
    setBusy("listing");
    try {
      const response = await fetch(`/ops/api/organisations/${organisation.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input.input),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not save the listing.");
      setSuccess("Listing saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the listing.");
    } finally {
      setBusy(null);
    }
  }

  async function regenerateCode() {
    setBusy("code");
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/ops/api/organisations/${organisation.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "regenerate_code" }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        organisation?: OpsOrganisationWithMembers;
      };
      if (!response.ok) throw new Error(body.error || "Could not regenerate code.");
      setFreshCode(body.organisation?.join_code ?? null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not regenerate code.");
    } finally {
      setBusy(null);
    }
  }

  async function createAdmin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("admin");
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/ops/api/organisations/${organisation.id}/admins`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        // A blank password is left out: an existing school admin login keeps
        // its own, and the API says when a new one needs one.
        body: JSON.stringify({
          email: adminForm.email.trim(),
          display_name: adminForm.display_name.trim() || null,
          ...(adminForm.password ? { password: adminForm.password } : {}),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { existing_login?: boolean };
      if (!response.ok) {
        const info = apiError(body, response.status, "Could not create admin login.");
        throw new Error(adminErrorMessage(info.code, info.message));
      }
      setSuccess(
        body.existing_login
          ? `${adminForm.email.trim()} already had a login, so it can now run ${organisation.name} too. They sign in with their current password.`
          : "Admin login created."
      );
      setAdminForm({ email: "", password: "", display_name: "" });
      // Re-read the admin count, so "No one can sign in" clears.
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create admin login.");
    } finally {
      setBusy(null);
    }
  }

  async function revokeAdmin(admin: OrganisationAdmin) {
    if (
      !window.confirm(
        `Revoke ${admin.email}'s access to ${organisation.name}? They lose the portal on their next page load. Any other school they run keeps its access. To undo, add the same email again.`
      )
    ) {
      return;
    }
    setBusy(`revoke-${admin.id}`);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/ops/api/organisations/${organisation.id}/admins/${admin.id}`, {
        method: "DELETE",
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiError(body, response.status, "Could not revoke that admin login.").message);
      setSuccess(`${admin.email} can no longer sign in to ${organisation.name}.`);
      // Re-read the list and the admin count.
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke that admin login.");
    } finally {
      setBusy(null);
    }
  }

  async function patchOrganisation(fields: Record<string, unknown>, key: string, fallback: string): Promise<boolean> {
    setBusy(key);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/ops/api/organisations/${organisation.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(fields),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiError(body, response.status, fallback).message);
      router.refresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function saveDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = details.name.trim();
    const email = details.contact_email.trim();
    if (!name) {
      setSuccess(null);
      setError("The school needs a name.");
      return;
    }
    if (name.length > 160) {
      setSuccess(null);
      setError("The name must be 160 characters or fewer.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSuccess(null);
      setError("The contact email doesn't look right.");
      return;
    }
    const ok = await patchOrganisation(
      {
        name,
        legal_name: details.legal_name.trim() || null,
        contact_name: details.contact_name.trim() || null,
        contact_email: email || null,
        contact_phone: details.contact_phone.trim() || null,
      },
      "details",
      "Could not save the details."
    );
    if (ok) setSuccess("Details saved.");
  }

  async function toggleAssistant(next: boolean) {
    const ok = await patchOrganisation({ assistant_enabled: next }, "assistant", "Could not change Diary on WhatsApp.");
    if (ok) setSuccess(next ? `Diary on WhatsApp is on for ${organisation.name}.` : `Diary on WhatsApp is off for ${organisation.name}.`);
  }

  async function changeStatus(next: OrganisationStatus) {
    if (!window.confirm(statusChangeConfirm(organisation.name, next))) return;
    const ok = await patchOrganisation({ status: next }, `status-${next}`, "Could not change the status.");
    if (ok) {
      setSuccess(
        next === "active" ? `${organisation.name} is active again.` : `${organisation.name} is cancelled. Its seats have ended.`
      );
    }
  }

  const status = STATUS_COPY[organisation.status] ?? STATUS_COPY.active;

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/ops/organisations">Schools</BackLink>
        <PageHeading title={organisation.name} action={<StatusPill label={status.label} tone={status.tone} />}>
          {organisation.legal_name || "No legal name"} · {organisation.contact_email || "No contact email"}
        </PageHeading>
      </div>

      {error ? (
        <Notice tone="red" icon="alert">
          {error}
        </Notice>
      ) : null}
      {success ? (
        <Notice icon="check" role="status">
          {success}
        </Notice>
      ) : null}

      <Card tone="mint" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-fg2">Join code</p>
          <p className="font-heading text-[32px] leading-[40px] tabular-nums">{freshCode || organisation.join_code}</p>
          <p className="text-sm text-fg2">
            {freshCode || /^\d+$/.test(organisation.join_code) ? "Instructors enter this in Settings in the app to join" : "Shown in full only when it is made. Make a new code to see one."}
          </p>
        </div>
        <Pill small variant="outline" icon="refresh" onClick={regenerateCode} busy={busy === "code"}>
          {busy === "code" ? "Making a code…" : "New code"}
        </Pill>
      </Card>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Linked instructors" value={String(totals.instructors)} />
        <Stat label="In a lesson" value={String(totals.inLesson)} />
        <Stat label="Lessons" value={String(totals.lessonCount)} />
        <Stat label="Revenue" value={formatPence(totals.revenuePence)} />
      </div>

      <Card aria-labelledby="status-title">
        <CardHeader id="status-title" title="Status and details" />
        <p className="mt-1 text-sm text-fg2">
          {organisation.status === "active"
            ? "Its admins use the portal and its members are listed through it"
            : "Its seats have ended, and its admins can only read its past invoices"}
        </p>
        <form onSubmit={saveDetails} className="mt-5 grid gap-5 md:grid-cols-2" aria-label="School details">
            <Field label="Name" value={details.name} onChange={(e) => setDetails((d) => ({ ...d, name: e.target.value }))} required maxLength={160} />
            <Field label="Legal name" value={details.legal_name} onChange={(e) => setDetails((d) => ({ ...d, legal_name: e.target.value }))} placeholder="Optional" />
            <Field label="Contact name" value={details.contact_name} onChange={(e) => setDetails((d) => ({ ...d, contact_name: e.target.value }))} />
            <Field label="Contact email" value={details.contact_email} onChange={(e) => setDetails((d) => ({ ...d, contact_email: e.target.value }))} type="email" />
            <Field label="Contact phone" value={details.contact_phone} onChange={(e) => setDetails((d) => ({ ...d, contact_phone: e.target.value }))} type="tel" />
            <div className="flex flex-wrap gap-2 md:col-span-2">
            <Pill type="submit" busy={busy === "details"}>
              {busy === "details" ? "Saving…" : "Save details"}
            </Pill>
            {organisation.status !== "active" ? (
              <Pill variant="secondary" onClick={() => void changeStatus("active")} disabled={busy !== null}>
                {busy === "status-active" ? "Reactivating…" : "Reactivate"}
              </Pill>
            ) : null}
            {organisation.status !== "closed" ? (
              <Pill variant="danger" onClick={() => void changeStatus("closed")} disabled={busy !== null}>
                {busy === "status-closed" ? "Cancelling…" : "Cancel school"}
              </Pill>
            ) : null}
          </div>
        </form>
      </Card>

      <section aria-labelledby="instructors-title" className="space-y-3">
        <h2 id="instructors-title" className="font-heading text-xl leading-tight tracking-[-0.02em]">
          Instructors
        </h2>
        {organisation.members.length === 0 ? (
          <Card as="div">
            <EmptyCopy icon="users" title="No instructors yet" body="They appear here once they enter the code in the app." />
          </Card>
        ) : (
          <Table
            minWidth={1100}
            head={[
              { label: "Instructor" },
              { label: "Status" },
              { label: "Current lesson" },
              { label: "Lessons", right: true },
              { label: "Revenue", right: true },
              { label: "Last 90 days" },
              { label: "", spoken: "Remove" },
            ]}
          >
            {organisation.members.map((row) => (
              <tr key={row.id}>
                <Td>
                  <Link href={`/ops/organisations/${organisation.id}/instructors/${row.id}`} className="font-semibold underline underline-offset-4">
                    {row.display_name}
                  </Link>
                  <p className="text-sm text-fg2">{row.email || row.instructor_id}</p>
                </Td>
                <Td className="text-fg2">{sentence(row.status)}</Td>
                <Td className="text-fg2">
                  {presenceLabel(row.lesson_presence)}
                  {row.active_lesson_label ? ` · ${row.active_lesson_label}` : ""}
                </Td>
                <Td right>{row.lesson_count}</Td>
                <Td right className="font-semibold">
                  {formatPence(row.revenue_pence)}
                </Td>
                <Td className="text-fg2">{memberRecord90d(row)}</Td>
                <Td right>
                  <RemoveMemberButton
                    endpoint={`/ops/api/organisations/${organisation.id}/members/${row.instructor_id}`}
                    instructorName={row.display_name}
                    organisationName={organisation.name}
                  />
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </section>

      <Card>
        <SectionTitle title="Instructor fee terms" about="fee terms">
          <p>What this school charges its instructors, invoiced weekly from the school and paid by bank transfer.</p>
          <p>Changes apply from the next weekly invoice. Invoices already raised keep their terms.</p>
        </SectionTitle>
        <p className="text-sm text-fg2">Only Newdryve sets this. The school can see it.</p>

        <Card as="div" tone="grey" radius="tile" pad="p-4" className="mt-4">
          <p className="text-sm text-fg2">Current terms</p>
          <FeeTermsSummary terms={organisation.fee_terms} />
          {organisation.fee_terms?.set_at ? (
            <p className="mt-1 text-sm text-fg2">
              Set {longDate(organisation.fee_terms.set_at)}
              {organisation.fee_terms.set_by_email ? ` by ${organisation.fee_terms.set_by_email}` : ""}
            </p>
          ) : null}
        </Card>

        {organisation.fee_terms?.legacy ? (
          <Notice tone="amber" title="These are the school’s earlier terms" className="mt-4">
            They are still invoiced as they are, but no longer offered. Choose a fee mode below and save to replace them.
          </Notice>
        ) : null}

        <form onSubmit={saveFeeTerms} className="mt-5 space-y-5">
          <FeeTermsFields draft={feeDraft} onChange={setFeeDraft} idPrefix="detail" />
          <Pill type="submit" variant="secondary" disabled={!feeDraft.mode} busy={busy === "fees"}>
            {busy === "fees" ? "Saving…" : "Save fee terms"}
          </Pill>
        </form>
      </Card>

      {promotions !== undefined ? (
        <Card>
          <SectionTitle title="Intro offer" about="the intro offer">
            <p>The difference comes off the instructor&rsquo;s price for those hours, and a percentage fee follows the lower price. Newdryve never funds it.</p>
            <p>The school&rsquo;s admins can set this on their portal too.</p>
          </SectionTitle>
          <p className="text-sm text-fg2">A cheaper hourly rate for a learner&rsquo;s first lessons booked through this school</p>
          <div className="mt-4">
            <PromotionsPanel
              audience="ops"
              framed={false}
              name={organisation.name}
              promotions={promotions}
              error={promotionsError}
              endpoints={{
                create: `/ops/api/organisations/${organisation.id}/promotions`,
                update: (promotionId) => `/ops/api/organisations/${organisation.id}/promotions/${promotionId}`,
              }}
            />
          </div>
        </Card>
      ) : null}

      <Card aria-labelledby="assistant-title">
        <SectionTitle id="assistant-title" title="Diary on WhatsApp" about="the diary on WhatsApp">
          <p>Instructors link WhatsApp from Settings in the app. Requests reach them with Accept and Decline buttons, and each morning they get the day&rsquo;s lessons.</p>
          <p>Turning it off stops new links. Instructors already linked keep it until they unlink.</p>
        </SectionTitle>
        <p className="text-sm text-fg2">Lets this school&rsquo;s instructors run their diary from WhatsApp</p>
        {organisation.assistant_enabled == null ? (
          <p className="mt-4 text-[15px] text-fg2">Not available from this API yet.</p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <StatusPill label={organisation.assistant_enabled ? "On" : "Off"} tone={organisation.assistant_enabled ? "mint" : "grey"} />
            <Pill small variant="secondary" busy={busy === "assistant"} onClick={() => void toggleAssistant(!organisation.assistant_enabled)}>
              {busy === "assistant" ? "Saving…" : organisation.assistant_enabled ? "Turn off" : "Turn on"}
            </Pill>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle title="Listing" about="the listing">
          Learners see this school as one listing with its instructors&rsquo; combined availability. Instructors who agreed to be named appear as cards a learner can pick. Anyone who opted out stays unnamed.
        </SectionTitle>
        <p className="text-sm text-fg2">What learners see about this school</p>
        <form onSubmit={saveListing} className="mt-5 space-y-5">
          <ListingFields draft={listing} onChange={setListing} idPrefix="detail" />
          <Pill type="submit" variant="secondary" busy={busy === "listing"}>
            {busy === "listing" ? "Saving…" : "Save listing"}
          </Pill>
        </form>
      </Card>

      <Card>
        <SectionTitle title="Billing" about="billing">
          <p>Per instructor is the default: every linked instructor pays their own subscription.</p>
          <p>Per seat bills this school once for the seats it agreed to, and its instructors are not charged.</p>
        </SectionTitle>
        {/* Recording terms is not collecting money. Saying so here stops a
            founder assuming a school is paying because the numbers are set. */}
        <p className="text-sm text-fg2">This records what was agreed. It does not take payment.</p>

        <form onSubmit={saveBilling} className="mt-5 space-y-5">
          <Choices
            label="Who pays"
            value={billing.billing_mode}
            onChange={(billing_mode) => setBilling((b) => ({ ...b, billing_mode }))}
            options={[
              { value: "per_instructor", label: "Per instructor" },
              { value: "per_seat", label: "Per seat (school pays)" },
            ]}
          />

          {billing.billing_mode === "per_seat" ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                {/* Seats bought, not instructors linked: a school buys headroom
                    and fills it, and tying the two together would re-price them
                    every time somebody joined or left. */}
                <Field
                  label="Seats purchased"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={billing.seats_purchased}
                  onChange={(e) => setBilling((b) => ({ ...b, seats_purchased: e.target.value }))}
                  help={`${linkedCount} instructor${linkedCount === 1 ? "" : "s"} linked${seatsNumber != null && linkedCount > seatsNumber ? ", over the agreed seats" : ""}`}
                />
                <Field
                  label="Price per seat (£ a month)"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={billing.seat_price_pounds}
                  onChange={(e) => setBilling((b) => ({ ...b, seat_price_pounds: e.target.value }))}
                  help="It stays the same when the list price changes"
                />
              </div>
              <Select
                label="Seat subscription"
                value={billing.subscription_status}
                onChange={(e) => setBilling((b) => ({ ...b, subscription_status: e.target.value }))}
                help="Active or trialing covers every member’s membership. Set by hand for now."
              >
                <option value="">Not recorded</option>
                {SEAT_SUBSCRIPTION_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {sentence(value)}
                  </option>
                ))}
              </Select>

              {monthlyTotalPence != null ? (
                <Notice tone="grey" icon="card" title={`${formatPence(monthlyTotalPence)} a month`}>
                  {[seatsNumber ? `${seatsNumber} seats` : "", monthlyTotalPence ? `${formatPence(monthlyTotalPence * 12)} a year` : ""].filter(Boolean).join(" · ")}
                </Notice>
              ) : null}
            </>
          ) : null}

          <TextArea
            label="Notes"
            rows={2}
            value={billing.billing_notes}
            onChange={(e) => setBilling((b) => ({ ...b, billing_notes: e.target.value }))}
            placeholder="What was agreed, and with whom"
          />
          <Pill type="submit" variant="secondary" busy={busy === "billing"}>
            {busy === "billing" ? "Saving…" : "Save billing terms"}
          </Pill>
        </form>
      </Card>

      <Card>
        <SectionTitle title="Admin logins" about="admin logins">
          <p>Admins sign in at newdryve.com/organisations and see only their own school. There is no invite email, so pass the password on yourself.</p>
          <p>For someone who already runs another school or teaches for this one, leave the password blank. This school is added to the login they have.</p>
        </SectionTitle>
        {/* A school with no login is inert: it exists, it can have instructors
            linked, and nobody at the school can see any of it. */}
        {organisation.admin_count === 0 ? (
          <Notice tone="amber" icon="alert" title="No one can sign in to this organisation yet" className="mt-3">
            Create a login below, then send the school the email and password.
          </Notice>
        ) : (
          <p className="text-sm text-fg2">
            {organisation.admin_count === 1 ? "1 admin can sign in" : `${organisation.admin_count} admins can sign in`}
          </p>
        )}
        {admins === null ? (
          <p className="mt-2 text-sm text-fg2">The list of admin logins couldn&apos;t be loaded.</p>
        ) : admins.length > 0 ? (
          <ul aria-label="Admin logins" className="mt-3">
            {admins.map((admin) => (
              <li key={admin.id} className="flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-line py-3">
                <div className="min-w-0">
                  <p className={`truncate text-base font-semibold ${admin.status === "revoked" ? "text-fg2" : ""}`}>{admin.email}</p>
                  <p className="text-sm text-fg2">
                    {admin.display_name ? `${admin.display_name} · ` : ""}
                    {admin.status === "revoked"
                      ? `Revoked${admin.revoked_at ? ` ${longDate(admin.revoked_at)}` : ""}`
                      : admin.created_at
                        ? `Added ${longDate(admin.created_at)}`
                        : "Active"}
                  </p>
                </div>
                {admin.status === "revoked" ? (
                  <StatusPill label="Revoked" />
                ) : (
                  <Pill small variant="danger" onClick={() => void revokeAdmin(admin)} busy={busy === `revoke-${admin.id}`} aria-label={`Revoke access for ${admin.email}`}>
                    {busy === `revoke-${admin.id}` ? "Revoking…" : "Revoke access"}
                  </Pill>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        <form onSubmit={createAdmin} className="mt-4 grid gap-5 border-t-[1.5px] border-line pt-5 md:grid-cols-3">
          <Field
            label="Admin email"
            type="email"
            required
            value={adminForm.email}
            onChange={(event) => setAdminForm((cur) => ({ ...cur, email: event.target.value }))}
          />
          <Field
            label="Display name"
            value={adminForm.display_name}
            onChange={(event) => setAdminForm((cur) => ({ ...cur, display_name: event.target.value }))}
            placeholder="Optional"
          />
          <Field
            label="Temporary password"
            type="password"
            minLength={8}
            placeholder="New logins only"
            autoComplete="new-password"
            value={adminForm.password}
            onChange={(event) => setAdminForm((cur) => ({ ...cur, password: event.target.value }))}
          />
          <div className="md:col-span-3">
            <Pill type="submit" variant="secondary" busy={busy === "admin"}>
              {busy === "admin" ? "Creating login…" : "Create admin login"}
            </Pill>
          </div>
        </form>
      </Card>
    </div>
  );
}

/** A section's heading with its explanation behind the info button. */
function SectionTitle({ title, about, id, children }: { title: string; about: string; id?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="font-heading text-xl leading-tight tracking-[-0.02em]">
        {title}
      </h2>
      <InfoButton about={about}>{children}</InfoButton>
    </div>
  );
}

/** "past_due" as "Past due". */
function sentence(value: string): string {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function presenceLabel(value: string): string {
  if (value === "in_lesson") return "In lesson";
  if (value === "available") return "Available";
  if (value === "offline") return "Offline";
  return "Unknown";
}
