"use client";

import { useState } from "react";
import { apiError, readJson } from "@/lib/organisations/http";
import { Card, CardHeader, Field, Notice, Pill, StatusPill } from "@/components/organisations/ui";
import { HOURS_STATE_LABEL, adjustmentFromText, hoursDetail, hoursText, type LearnerHours } from "@/lib/organisations/packages";

// With the year: a package lasts a year or more, so "14 Nov" alone does not say which.
const USE_BY = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric" });
function expiryLabel(iso: string): string {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? "" : `use by ${USE_BY.format(at)}`;
}

export interface LearnerHoursPanelProps {
  organisationId: string;
  items: LearnerHours[];
}

/**
 * Each learner's hours with the school: what they bought, what is left, and
 * what is booked. The school can correct the hours (lessons taught before the
 * learner was added, an hour given back) or cancel a package. Lessons already
 * taught or booked with a package always stand.
 */
export default function LearnerHoursPanel({ organisationId, items }: LearnerHoursPanelProps) {
  const [rows, setRows] = useState<LearnerHours[]>(items);
  const [editing, setEditing] = useState<string | null>(null);
  const [hours, setHours] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function patch(row: LearnerHours, body: Record<string, unknown>, fallback: string): Promise<LearnerHours> {
    const res = await fetch(`/organisations/api/learner-packages/${row.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ organisation_id: organisationId, ...body }),
    });
    const json = await readJson(res);
    if (!res.ok) throw new Error(apiError(json, res.status, fallback).message);
    const item = (json as { item?: Partial<LearnerHours> } | null)?.item;
    if (!item) throw new Error(fallback);
    // The answer carries the new balance; who the learner is does not change.
    return { ...row, ...item, learner_name: row.learner_name, learner_phone_e164: row.learner_phone_e164, has_account: row.has_account };
  }

  function open(row: LearnerHours) {
    setMessage(null);
    setEditing(row.id);
    setHours(row.minutes_adjusted ? hoursText(row.minutes_adjusted) : "");
    setNote(row.adjust_note ?? "");
  }

  async function saveCorrection(event: React.FormEvent, row: LearnerHours) {
    event.preventDefault();
    setMessage(null);
    const checked = adjustmentFromText(hours);
    if (!checked.ok) {
      setMessage({ ok: false, text: checked.error });
      return;
    }
    setBusy(row.id);
    try {
      const saved = await patch(row, { minutes_adjusted: checked.minutes, adjust_note: note.trim() || null }, "Could not correct the hours.");
      setRows((list) => list.map((r) => (r.id === row.id ? { ...saved, minutes_adjusted: checked.minutes, adjust_note: note.trim() || null } : r)));
      setEditing(null);
      setMessage({ ok: true, text: `Saved. ${row.learner_name ?? "The learner"} now has ${saved.hours_left_label} left.` });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not correct the hours." });
    } finally {
      setBusy(null);
    }
  }

  async function cancel(row: LearnerHours) {
    const sure = window.confirm(
      `Cancel ${row.learner_name ?? "this learner"}'s ${row.name}? They will not be able to book with the hours that are left. Lessons already booked with it stay in the diary.`
    );
    if (!sure) return;
    setMessage(null);
    setBusy(row.id);
    try {
      const saved = await patch(row, { voided: true }, "Could not cancel the package.");
      setRows((list) => list.map((r) => (r.id === row.id ? saved : r)));
      setEditing(null);
      setMessage({ ok: true, text: "Package cancelled. Any refund is between you and the learner." });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not cancel the package." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card aria-labelledby="learner-hours-heading" pad="p-5 sm:p-6">
      <CardHeader id="learner-hours-heading" title="Learners’ hours" />
      <p className="mt-1 max-w-2xl text-[15px] leading-[22px] text-fg2">
        Everyone who has bought a package from you. The hours left are worked out from their lessons: a cancelled lesson
        gives its hours back, and a no-show uses them. Each learner sees the same number in the app.
      </p>

      {message ? (
        <div className="mt-4">
          {message.ok ? (
            <Notice tone="mint" icon="check" role="status">{message.text}</Notice>
          ) : (
            <Notice tone="red" icon="alert">{message.text}</Notice>
          )}
        </div>
      ) : null}

      {rows.length ? (
        <ul className="mt-4 divide-y-[1.5px] divide-line rounded-tile border-[1.5px] border-line">
          {rows.map((row) => (
            <li key={row.id} className="px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-base font-semibold">
                    <span>{row.learner_name ?? "Learner"}</span>
                    {row.has_account ? null : <StatusPill label="Not confirmed in the app yet" tone="grey" />}
                  </p>
                  <p className="mt-0.5 text-sm text-fg2">
                    {[row.name, row.learner_phone_e164, expiryLabel(row.expires_at)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-col sm:items-end sm:text-right">
                  {row.state === "active" ? (
                    <p className="text-[15px] font-semibold">{`${row.hours_left_label} left`}</p>
                  ) : (
                    <StatusPill label={HOURS_STATE_LABEL[row.state]} tone="grey" />
                  )}
                  <p className="mt-0.5 text-sm text-fg2">{hoursDetail(row)}</p>
                </div>
              </div>
              {row.state === "voided" ? null : editing === row.id ? (
                <form
                  onSubmit={(event) => saveCorrection(event, row)}
                  aria-label={`Correct ${row.learner_name ?? "the learner"}'s hours`}
                  className="mt-3 grid gap-4 rounded-tile bg-grey p-4 sm:grid-cols-2"
                >
                  <Field
                    label="Correction (hours)"
                    inputMode="text"
                    value={hours}
                    placeholder="-4"
                    onChange={(e) => setHours(e.target.value)}
                    help="A minus for hours they had already used before you added them, for example -4. A plus for hours you give back. Empty for none."
                  />
                  <Field label="Note" optional value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <Pill type="submit" small disabled={busy !== null} busy={busy === row.id}>
                      {busy === row.id ? "Saving…" : "Save correction"}
                    </Pill>
                    <Pill variant="secondary" small onClick={() => setEditing(null)} disabled={busy !== null}>
                      Close
                    </Pill>
                    <Pill variant="danger" small onClick={() => cancel(row)} disabled={busy !== null}>
                      Cancel this package
                    </Pill>
                  </div>
                </form>
              ) : (
                <Pill
                  variant="secondary"
                  small
                  className="mt-2"
                  onClick={() => open(row)}
                  disabled={busy !== null}
                  aria-label={`Correct ${row.learner_name ?? "the learner"}'s hours`}
                >
                  Correct hours
                </Pill>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[15px] leading-[22px] text-fg2">
          Nobody yet. A learner appears here as soon as your office books them from WhatsApp and says which package they
          paid for.
        </p>
      )}
    </Card>
  );
}
