"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import FeeTermsFields, {
  EMPTY_FEE_TERMS_DRAFT,
  FeeTermsSummary,
  feeTermsErrorMessage,
  feeTermsInputFromDraft,
  type FeeTermsDraft,
} from "@/components/ops/FeeTermsFields";
import ListingFields from "@/components/ops/ListingFields";
import { listingInputFromDraft, type ListingDraft } from "@/lib/organisations/listing";
import {
  formatPence,
  organisationTotals,
  type OpsOrganisationWithMembers,
} from "@/lib/ops/types";
import { Card, CardHeader, EmptyCopy, Field, InfoButton, Notice, PageHeading, Pill, PillLink, Row, Stat, StatusPill } from "@/components/organisations/ui";

export default function OrganisationsClient({
  organisations,
}: {
  organisations: OpsOrganisationWithMembers[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    legal_name: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
  });
  const [feeDraft, setFeeDraft] = useState<FeeTermsDraft>(EMPTY_FEE_TERMS_DRAFT);
  const [listing, setListing] = useState<ListingDraft>({ bio: "", logo_url: "", primary_color: "" });

  const totals = useMemo(() => {
    const allMembers = organisations.flatMap((org) => org.members);
    return {
      organisations: organisations.length,
      ...organisationTotals(allMembers),
    };
  }, [organisations]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedCode(null);
    // Fee terms are part of onboarding: Newdryve sets them here, and the
    // school can only read them.
    const fees = feeTermsInputFromDraft(feeDraft);
    if (!fees.ok) {
      setError(fees.error);
      return;
    }
    const listingInput = listingInputFromDraft(listing);
    if (!listingInput.ok) {
      setError(listingInput.error);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/ops/api/organisations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, ...listingInput.input, fee_terms: fees.input }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        details?: unknown;
        organisation?: OpsOrganisationWithMembers;
      };
      if (!response.ok) throw new Error(feeTermsErrorMessage(body, "Could not create the school."));
      setCreatedCode(body.organisation?.join_code ?? null);
      setOpen(false);
      setForm({ name: "", legal_name: "", contact_name: "", contact_email: "", contact_phone: "" });
      setFeeDraft(EMPTY_FEE_TERMS_DRAFT);
      setListing({ bio: "", logo_url: "", primary_color: "" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the school.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Schools"
        action={
          <div className="flex items-center gap-1">
            <InfoButton about="schools">
              Create a school, give it its eight-digit join code, then see the instructors who connect from the app.
            </InfoButton>
            {open ? null : (
              <Pill small icon="plus" onClick={() => setOpen(true)}>
                Add a school
              </Pill>
            )}
          </div>
        }
      >
        Driving schools on Newdryve, their instructors and what they charge
      </PageHeading>

      {createdCode ? (
        <Notice icon="check" title="School created. Its join code:" role="status">
          <p className="font-heading text-[32px] leading-[40px] tabular-nums">{createdCode}</p>
          <p>Give it to the school. Its instructors enter it in Settings in the app.</p>
        </Notice>
      ) : null}

      {open ? (
        <Card>
          <form onSubmit={create} className="space-y-6" aria-label="Add a school">
            <h2 className="font-heading text-xl leading-tight tracking-[-0.02em]">Add a school</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <Field
                label="School name"
                required
                value={form.name}
                onChange={(event) => setForm((cur) => ({ ...cur, name: event.target.value }))}
                placeholder="Norwich Driving School"
              />
              <Field label="Legal name" value={form.legal_name} onChange={(event) => setForm((cur) => ({ ...cur, legal_name: event.target.value }))} placeholder="Optional" />
              <Field
                label="Contact name"
                value={form.contact_name}
                onChange={(event) => setForm((cur) => ({ ...cur, contact_name: event.target.value }))}
                placeholder="Who runs the account"
              />
              <Field
                label="Contact email"
                type="email"
                value={form.contact_email}
                onChange={(event) => setForm((cur) => ({ ...cur, contact_email: event.target.value }))}
                placeholder="owner@example.com"
              />
              <Field
                label="Contact phone"
                type="tel"
                value={form.contact_phone}
                onChange={(event) => setForm((cur) => ({ ...cur, contact_phone: event.target.value }))}
                placeholder="Optional"
              />
            </div>

            <fieldset className="border-t-[1.5px] border-line pt-5">
              <legend className="float-left font-heading text-xl leading-tight tracking-[-0.02em]">What it charges its instructors</legend>
              <p className="clear-both mb-4 pt-1 text-sm text-fg2">Only Newdryve sets this. The school sees it and invoices its instructors weekly.</p>
              <FeeTermsFields draft={feeDraft} onChange={setFeeDraft} idPrefix="create" />
            </fieldset>

            <fieldset className="border-t-[1.5px] border-line pt-5">
              <legend className="float-left font-heading text-xl leading-tight tracking-[-0.02em]">Listing</legend>
              <p className="clear-both mb-4 pt-1 text-sm text-fg2">Learners find the school as one listing. All optional.</p>
              <ListingFields draft={listing} onChange={setListing} idPrefix="create" />
            </fieldset>

            {error ? (
              <Notice tone="red" icon="alert">
                {error}
              </Notice>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Pill type="submit" busy={busy}>
                {busy ? "Creating…" : "Create school"}
              </Pill>
              <Pill variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
                Cancel
              </Pill>
            </div>
          </form>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Schools" value={String(totals.organisations)} />
        <Stat label="Linked instructors" value={String(totals.instructors)} />
        <Stat label="In a lesson" value={String(totals.inLesson)} />
        <Stat label="Total revenue" value={formatPence(totals.revenuePence)} />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        {organisations.map((organisation) => {
          const summary = organisationTotals(organisation.members);
          const shown = organisation.members.slice(0, 4);
          return (
            <Card key={organisation.id} as="article">
              <CardHeader
                title={organisation.name}
                action={<StatusPill label={organisation.status === "closed" ? "Cancelled" : "Active"} tone={organisation.status === "closed" ? "grey" : "mint"} />}
              />
              <p className="mt-1 text-sm text-fg2">
                {organisation.contact_email || "No contact email"} · Join code <span className="font-semibold tabular-nums text-fg1">{organisation.join_code}</span>
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                <Figure label="Instructors" value={String(summary.instructors)} />
                <Figure label="In a lesson" value={String(summary.inLesson)} />
                <Figure label="Lessons" value={String(summary.lessonCount)} />
                <Figure label="Revenue" value={formatPence(summary.revenuePence)} />
              </dl>

              <div className="mt-4 border-t-[1.5px] border-line pt-4">
                <p className="text-sm text-fg2">Instructor fee</p>
                <FeeTermsSummary terms={organisation.fee_terms} />
                {organisation.fee_terms?.legacy ? <p className="mt-1 text-sm text-amber-ink">Open the school to set new terms</p> : null}
              </div>

              <div className="mt-4">
                {shown.map((member) => (
                  <Row
                    key={member.id}
                    title={
                      <Link href={`/ops/organisations/${organisation.id}/instructors/${member.id}`} className="underline-offset-4 hover:underline">
                        {member.display_name}
                      </Link>
                    }
                    sub={`${member.email || member.instructor_id} · ${presenceLabel(member.lesson_presence)}`}
                    right={formatPence(member.revenue_pence)}
                  />
                ))}
                {organisation.members.length === 0 ? (
                  <p className="border-t-[1.5px] border-line py-4 text-[15px] text-fg2">No instructors yet. They appear here once they join with the code.</p>
                ) : organisation.members.length > shown.length ? (
                  <p className="border-t-[1.5px] border-line pt-3 text-sm text-fg2">And {organisation.members.length - shown.length} more</p>
                ) : null}
              </div>

              <PillLink small variant="secondary" href={`/ops/organisations/${organisation.id}`} aria-label={`Open ${organisation.name}`} className="mt-3">
                Open school
              </PillLink>
            </Card>
          );
        })}
      </div>

      {organisations.length === 0 ? (
        <Card as="div">
          <EmptyCopy icon="building" title="No schools yet" body="Add the first one to get its join code." />
        </Card>
      ) : null}
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-fg2">{label}</dt>
      <dd className="text-base font-semibold">{value}</dd>
    </div>
  );
}

function presenceLabel(value: string): string {
  if (value === "in_lesson") return "In lesson";
  if (value === "available") return "Available";
  if (value === "offline") return "Offline";
  return "Unknown";
}
