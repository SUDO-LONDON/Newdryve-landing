"use client";

import { useState } from "react";
import {
  CANCEL_NOTICE_HOURS,
  LATE_CANCEL_FEE_BPS,
  describePolicy,
  draftFromPolicy,
  lateFeeLabel,
  noticeLabel,
  policyInputFromDraft,
  type CancellationPolicyDraft,
  type CancellationPolicyResponse,
} from "@/lib/organisations/cancellation-policy";
import { apiError, readJson } from "@/lib/organisations/http";
import { Card, Notice, Pill, Select } from "@/components/organisations/ui";

export interface SchoolPolicy {
  id: string;
  name: string;
  /** Null when the policy could not be read; the form then says so instead of guessing. */
  policy: CancellationPolicyResponse | null;
  error?: string | null;
}

/**
 * The school's cancellation policy (ADR-044): how much notice a learner must
 * give, and what a later cancellation costs. It applies to every booking made
 * with the school's members from the change on, and members cannot set their
 * own while it applies. Saved with PUT /v1/organisations/me/cancellation-policy.
 */
export default function CancellationPolicyForm({ schools }: { schools: SchoolPolicy[] }) {
  return (
    <section aria-labelledby="cancellation-title" className="mt-8">
      <h2 id="cancellation-title" className="font-heading text-2xl leading-tight tracking-[-0.02em]">
        Cancellation policy
      </h2>
      <p className="mt-2 max-w-3xl text-[15px] leading-[22px] text-fg2">
        How much notice learners must give to cancel a lesson with your instructors, and what a later cancellation costs.
        It applies to every lesson booked from the moment you save; lessons already booked keep the policy they were
        booked under. Your instructors can&rsquo;t change it in the app while it applies.
      </p>
      <div className="mt-4 space-y-6">
        {schools.map((school) => (
          <SchoolPolicyForm key={school.id} school={school} showName={schools.length > 1} />
        ))}
      </div>
    </section>
  );
}

function SchoolPolicyForm({ school, showName }: { school: SchoolPolicy; showName: boolean }) {
  const [saved, setSaved] = useState(school.policy);
  const [draft, setDraft] = useState<CancellationPolicyDraft>(() =>
    draftFromPolicy(school.policy?.cancellation_policy ?? { notice_hours: 24, late_fee_bps: 5000 })
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    school.policy ? null : { ok: false, text: school.error || "Could not load your cancellation policy. Reload to try again." }
  );

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const checked = policyInputFromDraft(school.id, draft);
    if (!checked.ok) {
      setMessage({ ok: false, text: checked.error });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/organisations/api/cancellation-policy", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(checked.input),
      });
      const json = await readJson(res);
      if (!res.ok) throw new Error(apiError(json, res.status, "Could not save the cancellation policy.").message);
      const next = json as CancellationPolicyResponse;
      setSaved(next);
      setDraft(draftFromPolicy(next.cancellation_policy));
      setMessage({
        ok: true,
        text: next.applied
          ? "Saved. New bookings with your instructors use this policy from now on."
          : "Saved. It applies once Newdryve reactivates your school.",
      });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not save the cancellation policy." });
    } finally {
      setBusy(false);
    }
  }

  const preview = policyInputFromDraft(school.id, draft);

  return (
    <Card as="div">
      <form onSubmit={save} aria-label={`Cancellation policy for ${school.name}`}>
        {showName ? <h3 className="mb-4 font-heading text-xl leading-tight tracking-[-0.02em]">{school.name}</h3> : null}
        {saved && !saved.applied ? (
          <Notice tone="amber" icon="alert" className="mb-4">
            Your school has been cancelled, so each instructor&rsquo;s own policy applies. This one comes back if Newdryve
            reactivates the school.
          </Notice>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Notice needed to cancel"
            value={draft.notice_hours}
            onChange={(e) => setDraft((d) => ({ ...d, notice_hours: e.target.value }))}
          >
            {CANCEL_NOTICE_HOURS.map((h) => (
              <option key={h} value={h}>
                {noticeLabel(h)}
              </option>
            ))}
          </Select>
          <Select
            label="Late cancellation fee"
            value={draft.late_fee_bps}
            onChange={(e) => setDraft((d) => ({ ...d, late_fee_bps: e.target.value }))}
          >
            {LATE_CANCEL_FEE_BPS.map((bps) => (
              <option key={bps} value={bps}>
                {lateFeeLabel(bps)}
              </option>
            ))}
          </Select>
        </div>
        {preview.ok ? <p className="mt-3 text-[15px] leading-[21px] text-fg2">{describePolicy(preview.input)}</p> : null}
        {message ? (
          message.ok ? (
            <Notice tone="mint" icon="check" role="status" className="mt-4">
              {message.text}
            </Notice>
          ) : (
            <Notice tone="red" icon="alert" className="mt-4">
              {message.text}
            </Notice>
          )
        ) : null}
        <Pill
          type="submit"
          // Never save over a policy that could not be read: the selects would
          // only be showing the default.
          busy={busy}
          disabled={busy || !saved}
          className="mt-5 w-full sm:w-auto"
        >
          {busy ? "Saving…" : "Save cancellation policy"}
        </Pill>
      </form>
    </Card>
  );
}
