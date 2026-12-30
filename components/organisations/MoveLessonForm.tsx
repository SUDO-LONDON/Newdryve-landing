"use client";

import { useState } from "react";
import { Field, Notice, Pill } from "@/components/organisations/ui";
import { londonInstant } from "@/lib/organisations/calendar";
import { londonDateOf, londonToday, longDate, time } from "@/lib/organisations/format";
import type { RescheduleOffer } from "@/lib/organisations/requests";
import { apiError, readJson } from "@/lib/organisations/http";

export const MAX_MOVE_NOTE = 300;

const ERROR_TEXT: Record<string, string> = {
  slot_unavailable: "The instructor is not free at that time. Choose another.",
  learner_lesson_clash: "The learner already has a lesson at that time. Choose another.",
  new_time_invalid: "Choose a time at least 30 minutes from now.",
  same_time: "That is the time the lesson is already booked for.",
  lesson_not_movable: "Only a booked lesson, or a request your school is still deciding, can be moved here.",
  lesson_too_close: "This lesson is too close to its start to move, or has already started.",
  reschedule_pending: "The learner has already asked to move this lesson. Their instructor answers that first.",
  school_reschedule_not_ready: "Moving a lesson from the portal is not switched on yet. Try again shortly.",
};

/** What the learner has done with the school's last request to move the lesson, in the school's words. */
export function rescheduleOfferText(offer: RescheduleOffer | null | undefined, learner: string): string | null {
  if (!offer) return null;
  const when = `${longDate(londonDateOf(offer.new_starts_at))}, ${time(offer.new_starts_at)}`;
  if (offer.status === "pending") return `You asked ${learner} to move this lesson to ${when}. They haven't answered yet.`;
  if (offer.status === "accepted") return `${learner} accepted. The lesson is now ${when}.`;
  if (offer.status === "declined") {
    return offer.resolved_by_timeout
      ? `${learner} didn't answer about ${when}, so the lesson stays as booked. You can ask again.`
      : `${learner} declined ${when}. The lesson stays as booked. You can ask again.`;
  }
  return null;
}

/** "14:30" as minutes past midnight, or null. */
function minutesOf(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/**
 * The school asks the learner to move a lesson: "can we do this time
 * instead?". The learner accepts or declines in the app; nothing moves until
 * they accept, and if they decline the lesson stays as booked.
 */
export default function MoveLessonForm({
  bookingId,
  organisationId,
  learner,
  notFoundText,
  onDone,
}: {
  bookingId: string;
  organisationId?: string;
  /** The learner's name, for the wording; "the learner" when not known. */
  learner?: string;
  notFoundText?: string;
  onDone: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [clock, setClock] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const who = learner || "The learner";
  const minutes = minutesOf(clock);
  const ready = Boolean(date) && minutes != null;

  async function submit() {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/organisations/api/bookings/${bookingId}/reschedule-offers`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          starts_at: londonInstant(date, minutes!),
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(organisationId ? { organisation_id: organisationId } : {}),
        }),
      });
      const body = await readJson(response);
      if (!response.ok) {
        const info = apiError(body, response.status, "Could not send that.");
        setError((info.code && ERROR_TEXT[info.code]) || (response.status === 404 && notFoundText) || info.message);
        return;
      }
      setOpen(false);
      setDate("");
      setClock("");
      setNote("");
      onDone(`${who} has been asked. The lesson moves only if they accept; if they decline it stays as booked.`);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Pill variant="outline" small full onClick={() => setOpen(true)}>
        Ask to move this lesson
      </Pill>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <Field compact type="date" label="New day" min={londonToday()} value={date} onChange={(e) => setDate(e.target.value)} disabled={busy} className="w-44" />
        <Field compact type="time" label="New start time" step={300} value={clock} onChange={(e) => setClock(e.target.value)} disabled={busy} className="w-36" />
      </div>
      <Field
        compact
        label="Reason"
        optional
        help={`${who} is sent the new time and accepts or declines it in the app. The lesson keeps its length and price.`}
        value={note}
        maxLength={MAX_MOVE_NOTE}
        onChange={(e) => setNote(e.target.value)}
        disabled={busy}
      />
      {error ? (
        <Notice tone="red" icon="alert" role="alert">
          <p>{error}</p>
        </Notice>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Pill small busy={busy} onClick={submit} disabled={busy || !ready}>
          {busy ? "Sending…" : "Send to the learner"}
        </Pill>
        <Pill variant="outline" small onClick={() => { setOpen(false); setError(null); }} disabled={busy}>
          Never mind
        </Pill>
      </div>
    </div>
  );
}
