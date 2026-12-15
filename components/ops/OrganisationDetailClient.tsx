"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FeeTermsFields, {
  FeeTermsSummary,
  LegacyBadge,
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

// A school has no membership and cannot be paused (Newdryve ADR-060): it is
// active or cancelled, stored as `closed`. Its instructors' seats are paused
// one at a time, from the school portal or the app.
const STATUS_COPY: Record<OrganisationStatus, { label: string; tone: string }> = {
  active: { label: "Active", tone: "bg-racing-green/10 text-racing-green" },
  closed: { label: "Cancelled", tone: "bg-canvas text-ink-secondary" },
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
          : "Organisation admin login created."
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
        <Link href="/ops/organisations" className="text-sm text-racing-green hover:underline">
          ← Schools
        </Link>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-racing-green">
              School
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl text-ink">{organisation.name}</h1>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.tone}`}>{status.label}</span>
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              {organisation.legal_name || "No legal name"} · {organisation.contact_email || "No contact email"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-white p-4">
            <p className="text-[11px] uppercase tracking-wider text-ink-muted">Join code</p>
            <p className="mt-1 font-mono text-3xl tracking-[0.18em] text-ink">
              {freshCode || organisation.join_code}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Instructors enter this in app settings to join the organisation.
            </p>
            <button
              type="button"
              onClick={regenerateCode}
              disabled={busy === "code"}
              className="mt-2 text-sm font-semibold text-racing-green disabled:opacity-60"
            >
              {busy === "code" ? "Regenerating..." : "Regenerate code"}
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-blush-border bg-blush-surface p-4 text-sm text-deep-rose">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="rounded-xl border border-racing-green/20 bg-racing-green/10 p-4 text-sm font-medium text-racing-green">
          {success}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Linked instructors" value={String(totals.instructors)} />
        <StatTile label="In a lesson" value={String(totals.inLesson)} />
        <StatTile label="Lessons" value={String(totals.lessonCount)} />
        <StatTile label="Revenue" value={formatPence(totals.revenuePence)} />
      </div>

      <section className="rounded-2xl border border-border bg-white p-5" aria-labelledby="status-title">
        <h2 id="status-title" className="font-display text-lg text-ink">Status and details</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          {organisation.status === "active"
            ? "Active: its admins use the portal and its members are listed through it."
            : "Cancelled: its seats have ended, and its admins can only read its past invoices."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {organisation.status !== "active" ? (
            <button
              type="button"
              onClick={() => void changeStatus("active")}
              disabled={busy !== null}
              className="rounded-full bg-racing-green px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy === "status-active" ? "Reactivating…" : "Reactivate"}
            </button>
          ) : null}
          {organisation.status !== "closed" ? (
            <button
              type="button"
              onClick={() => void changeStatus("closed")}
              disabled={busy !== null}
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-deep-rose disabled:opacity-60"
            >
              {busy === "status-closed" ? "Cancelling…" : "Cancel school"}
            </button>
          ) : null}
        </div>

        <form onSubmit={saveDetails} className="mt-5 grid gap-4 md:grid-cols-2" aria-label="School details">
          <label className="text-sm font-medium text-ink">
            Name
            <input
              required
              maxLength={160}
              value={details.name}
              onChange={(e) => setDetails((d) => ({ ...d, name: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
            />
          </label>
          <label className="text-sm font-medium text-ink">
            Legal name
            <input
              value={details.legal_name}
              onChange={(e) => setDetails((d) => ({ ...d, legal_name: e.target.value }))}
              placeholder="Optional"
              className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
            />
          </label>
          <label className="text-sm font-medium text-ink">
            Contact name
            <input
              value={details.contact_name}
              onChange={(e) => setDetails((d) => ({ ...d, contact_name: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
            />
          </label>
          <label className="text-sm font-medium text-ink">
            Contact email
            <input
              type="email"
              value={details.contact_email}
              onChange={(e) => setDetails((d) => ({ ...d, contact_email: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
            />
          </label>
          <label className="text-sm font-medium text-ink">
            Contact phone
            <input
              type="tel"
              value={details.contact_phone}
              onChange={(e) => setDetails((d) => ({ ...d, contact_phone: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
            />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busy === "details"}
              className="rounded-full bg-racing-green px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy === "details" ? "Saving…" : "Save details"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-display text-lg text-ink">Instructors</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="border-b border-border bg-blush-surface/60 text-[11px] uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-3 py-3">Instructor</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Current lesson</th>
                <th className="px-3 py-3 text-right">Lessons</th>
                <th className="px-3 py-3 text-right">Revenue</th>
                <th className="px-3 py-3">Last 90 days</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {organisation.members.map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-ink">{row.display_name}</p>
                    <p className="text-xs text-ink-muted">{row.email || row.instructor_id}</p>
                  </td>
                  <td className="px-3 py-3 text-ink-secondary">{row.status}</td>
                  <td className="px-3 py-3 text-ink-secondary">
                    {presenceLabel(row.lesson_presence)}
                    {row.active_lesson_label ? ` · ${row.active_lesson_label}` : ""}
                  </td>
                  <td className="px-3 py-3 text-right text-ink">{row.lesson_count}</td>
                  <td className="px-3 py-3 text-right font-medium text-ink">
                    {formatPence(row.revenue_pence)}
                  </td>
                  <td className="px-3 py-3 text-ink-secondary">{memberRecord90d(row)}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex items-start justify-end gap-3">
                      <Link
                        href={`/ops/organisations/${organisation.id}/instructors/${row.id}`}
                        className="text-sm font-semibold text-racing-green hover:underline"
                      >
                        View
                      </Link>
                      <RemoveMemberButton
                        endpoint={`/ops/api/organisations/${organisation.id}/members/${row.instructor_id}`}
                        instructorName={row.display_name}
                        organisationName={organisation.name}
                        className="text-sm font-semibold text-deep-rose hover:underline disabled:opacity-60"
                        errorClassName="max-w-56 text-right text-xs text-rose-800"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {organisation.members.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              No instructors linked yet. They will appear here after entering the code in the app.
            </p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-lg text-ink">Instructor fee terms</h2>
          {organisation.fee_terms?.legacy ? <LegacyBadge /> : null}
        </div>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          What this school charges its instructors, invoiced weekly from the school to each
          instructor and paid by bank transfer. Only Newdryve sets this; the school sees it
          read-only.
        </p>

        <div className="mt-4 rounded-xl border border-border bg-canvas px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-ink-muted">Current</p>
          <FeeTermsSummary terms={organisation.fee_terms} />
          {organisation.fee_terms?.set_at ? (
            <p className="mt-1 text-xs text-ink-muted">
              Set {longDate(organisation.fee_terms.set_at)}
              {organisation.fee_terms.set_by_email ? ` by ${organisation.fee_terms.set_by_email}` : ""}
            </p>
          ) : null}
        </div>

        {organisation.fee_terms?.legacy ? (
          <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong className="font-semibold">These are the school&rsquo;s earlier terms.</strong>{" "}
            They are still invoiced as they are, but they are no longer offered. Choose one of the
            four modes below and save to re-set them.
          </p>
        ) : null}

        <form onSubmit={saveFeeTerms} className="mt-4 space-y-4">
          <FeeTermsFields draft={feeDraft} onChange={setFeeDraft} idPrefix="detail" />
          <button
            type="submit"
            disabled={busy === "fees" || !feeDraft.mode}
            className="rounded-full bg-racing-green px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy === "fees" ? "Saving…" : "Save fee terms"}
          </button>
          <p className="text-xs text-ink-muted">
            Applies from the next weekly invoice. Invoices already raised keep the terms they were raised on.
          </p>
        </form>
      </section>

      {promotions !== undefined ? (
        <section className="rounded-2xl border border-border bg-white p-5" aria-labelledby="promotions-title">
          <h2 id="promotions-title" className="font-display text-lg text-ink">Intro offer</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
            A cheaper hourly rate for a learner&rsquo;s first lessons booked through this school. The difference
            comes off the instructor&rsquo;s price for those hours and a percentage fee follows the lower price;
            Newdryve never funds it. The school&rsquo;s admins can set this on their portal too.
          </p>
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
        </section>
      ) : null}

      <section className="rounded-2xl border border-border bg-white p-5" aria-labelledby="assistant-title">
        <h2 id="assistant-title" className="font-display text-lg text-ink">Diary on WhatsApp</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Lets this school&rsquo;s instructors link WhatsApp to Newdryve&rsquo;s diary assistant from the app&rsquo;s
          Settings. Requests then reach them on WhatsApp with Accept and Decline buttons, and each morning they get
          the day&rsquo;s lessons. Turning it off stops new links; instructors already linked keep it until they unlink.
        </p>
        {organisation.assistant_enabled == null ? (
          <p className="mt-4 text-sm text-ink-muted">Not available from this API yet.</p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-ink">{organisation.assistant_enabled ? "On" : "Off"}</span>
            <button
              type="button"
              disabled={busy === "assistant"}
              onClick={() => void toggleAssistant(!organisation.assistant_enabled)}
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink disabled:opacity-60"
            >
              {busy === "assistant" ? "Saving…" : organisation.assistant_enabled ? "Turn off" : "Turn on"}
            </button>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-display text-lg text-ink">Listing</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Learners see this organisation as one listing with its instructors&rsquo; combined
          availability. Instructors who agreed to be named appear on it as cards a learner can
          pick (ADR-042); anyone who opted out stays unnamed.
        </p>
        <form onSubmit={saveListing} className="mt-4 space-y-4">
          <ListingFields draft={listing} onChange={setListing} idPrefix="detail" />
          <button
            type="submit"
            disabled={busy === "listing"}
            className="rounded-full bg-racing-green px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy === "listing" ? "Saving…" : "Save listing"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-display text-lg text-ink">Billing</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Per instructor is the default: every linked instructor pays their own
          subscription. Per seat bills this school once for the seats it agreed to,
          and its instructors are not charged individually.
        </p>

        <form onSubmit={saveBilling} className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { value: "per_instructor", label: "Per instructor" },
              { value: "per_seat", label: "Per seat (school pays)" },
            ].map((option) => {
              const on = billing.billing_mode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setBilling((b) => ({ ...b, billing_mode: option.value as typeof b.billing_mode }))}
                  aria-pressed={on}
                  className={`rounded-full border px-4 py-2 text-sm ${
                    on ? "border-racing-green bg-racing-green text-white" : "border-border text-ink"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {billing.billing_mode === "per_seat" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-ink">
                  Seats purchased
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={billing.seats_purchased}
                    onChange={(e) => setBilling((b) => ({ ...b, seats_purchased: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
                  />
                  {/* Seats bought, not instructors linked: a school buys headroom
                      and fills it, and tying the two together would re-price them
                      every time somebody joined or left. */}
                  <span className="mt-1 block text-xs text-ink-muted">
                    What they agreed to pay for. {linkedCount} instructor{linkedCount === 1 ? "" : "s"} linked
                    {seatsNumber != null && linkedCount > seatsNumber ? " — over the agreed seats" : ""}.
                  </span>
                </label>

                <label className="text-sm font-medium text-ink">
                  Price per seat (£ / month)
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={billing.seat_price_pounds}
                    onChange={(e) => setBilling((b) => ({ ...b, seat_price_pounds: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
                  />
                  <span className="mt-1 block text-xs text-ink-muted">
                    Agreed with this school. A founding rate stays put when the list price moves.
                  </span>
                </label>
              </div>

              <label className="block max-w-sm text-sm font-medium text-ink">
                Seat subscription
                <select
                  value={billing.subscription_status}
                  onChange={(e) => setBilling((b) => ({ ...b, subscription_status: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-border bg-white px-3 py-2 text-ink"
                >
                  <option value="">Not recorded</option>
                  {SEAT_SUBSCRIPTION_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {value.replace("_", " ")}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-xs text-ink-muted">
                  Active or trialing covers every member&rsquo;s Newdryve membership. Recorded by hand until schools are billed
                  through Stripe.
                </span>
              </label>

              {monthlyTotalPence != null ? (
                <p className="rounded-xl border border-border bg-canvas px-4 py-3 text-sm text-ink">
                  <strong className="font-semibold">{formatPence(monthlyTotalPence)}</strong> a month
                  {seatsNumber ? ` · ${seatsNumber} seats` : ""}
                  {monthlyTotalPence ? ` · ${formatPence(monthlyTotalPence * 12)} a year` : ""}
                </p>
              ) : null}
            </>
          ) : null}

          <label className="block text-sm font-medium text-ink">
            Notes
            <textarea
              rows={2}
              value={billing.billing_notes}
              onChange={(e) => setBilling((b) => ({ ...b, billing_notes: e.target.value }))}
              placeholder="What was agreed, and with whom"
              className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-ink"
            />
          </label>

          <button
            type="submit"
            disabled={busy === "billing"}
            className="rounded-full bg-racing-green px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy === "billing" ? "Saving…" : "Save billing terms"}
          </button>

          {/* Recording terms is not collecting money. Saying so here stops a
              founder assuming a school is paying because the numbers are set. */}
          <p className="text-xs text-ink-muted">
            This records what was agreed. It does not start a subscription or take payment yet.
          </p>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-display text-lg text-ink">Organisation admin login</h2>
        {/* An organisation with no login is inert: it exists, it can have
            instructors linked, and nobody at the school can see any of it.
            Nothing said so, and this form is a section below the fold on a
            page you have to open deliberately — so the founder's next step
            was invisible right after creating one. */}
        {organisation.admin_count === 0 ? (
          <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong className="font-semibold">No one can sign in to this organisation yet.</strong>{" "}
            Create a login below and send the school the email and password. There is no
            invite email — you set the password and pass it on.
          </p>
        ) : (
          <p className="mt-2 text-sm text-ink-secondary">
            {organisation.admin_count === 1
              ? "1 admin can sign in."
              : `${organisation.admin_count} admins can sign in.`}
          </p>
        )}
        {admins === null ? (
          <p className="mt-2 text-xs text-ink-muted">The list of admin logins couldn&apos;t be loaded.</p>
        ) : admins.length > 0 ? (
          <ul aria-label="Admin logins" className="mt-3 divide-y divide-border rounded-xl border border-border">
            {admins.map((admin) => (
              <li key={admin.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className={`truncate text-sm font-medium ${admin.status === "revoked" ? "text-ink-muted line-through" : "text-ink"}`}>
                    {admin.email}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {admin.display_name ? `${admin.display_name} · ` : ""}
                    {admin.status === "revoked"
                      ? `Revoked${admin.revoked_at ? ` ${longDate(admin.revoked_at)}` : ""}`
                      : admin.created_at
                        ? `Added ${longDate(admin.created_at)}`
                        : "Active"}
                  </p>
                </div>
                {admin.status === "revoked" ? (
                  <span className="rounded-full bg-canvas px-2.5 py-1 text-xs font-semibold text-ink-secondary">Revoked</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void revokeAdmin(admin)}
                    disabled={busy === `revoke-${admin.id}`}
                    aria-label={`Revoke access for ${admin.email}`}
                    className="focus-ring inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-60"
                  >
                    {busy === `revoke-${admin.id}` ? "Revoking…" : "Revoke access"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Create an email/password login for this organisation. They will sign in at
          newdryve.com/organisations and only see their own linked instructors. For someone who
          already runs another school, or who teaches for this one, leave the password blank: this
          school is added to their existing login, and an instructor keeps teaching with it.
        </p>
        <form onSubmit={createAdmin} className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="text-sm font-medium text-ink">
            Admin email
            <input
              type="email"
              required
              value={adminForm.email}
              onChange={(event) => setAdminForm((cur) => ({ ...cur, email: event.target.value }))}
              className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="text-sm font-medium text-ink">
            Display name
            <input
              value={adminForm.display_name}
              onChange={(event) =>
                setAdminForm((cur) => ({ ...cur, display_name: event.target.value }))
              }
              placeholder="Optional"
              className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="text-sm font-medium text-ink">
            Temporary password
            <input
              type="password"
              minLength={8}
              placeholder="New logins only"
              autoComplete="new-password"
              value={adminForm.password}
              onChange={(event) =>
                setAdminForm((cur) => ({ ...cur, password: event.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={busy === "admin"}
              className="rounded-lg bg-racing-green px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy === "admin" ? "Creating login..." : "Create admin login"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-2xl text-ink">{value}</p>
    </div>
  );
}

function presenceLabel(value: string): string {
  if (value === "in_lesson") return "In lesson";
  if (value === "available") return "Available";
  if (value === "offline") return "Offline";
  return "Unknown";
}
