/**
 * The school's request desk (Newdryve ADR-074): requests a school decides
 * itself, the members it could give one to, and every member's day.
 * Client-safe types and helpers; the API is the Newdryve backend's
 * /v1/organisations/me/requests and /calendar.
 */

import { gbp } from "./format";

export type RequestRouting = "instructor" | "school";
export type DeskDecision = "book" | "send" | "decline";
export type DeskWarning = "manual_only" | "automatic_only" | "outside_area" | "language";
/**
 * Where a request the school holds or held ended up (Newdryve #820/#873):
 * still `waiting`; the school's own `booked`, `sent` or `declined`;
 * `learner_cancelled` while the school held it; `cancelled` another way (an
 * instructor's sick day); `lapsed` with nobody deciding; `closed` otherwise.
 */
export type RequestOutcome =
  | "waiting"
  | "booked"
  | "sent"
  | "declined"
  | "learner_cancelled"
  | "cancelled"
  | "lapsed"
  | "closed";

export interface RequestSummary {
  id: string;
  organisation: { id: string; name: string | null } | null;
  learner: { name: string };
  lesson: { code: string; label: string; duration_minutes: number } | null;
  starts_at: string;
  ends_at: string;
  pickup_label: string | null;
  price_pence: number;
  /**
   * A lesson paid with hours is a £0 booking: this is the trial or block the
   * hours came from and what the learner paid for it. Null for a lesson paid
   * on its own; absent before the API sent it.
   */
  paid_with?: { name: string | null; price_pence: number | null; minutes_total: number | null } | null;
  /** What declining sends back to the learner's card (a trial paid up front); null or absent when nothing. */
  decline_refund_pence?: number | null;
  status: string;
  waiting: boolean;
  expires_at: string;
  expired: boolean;
  requested_at: string;
  held_at: string | null;
  learner_chose: boolean;
  instructor: { id: string; name: string };
  passed_instructors: Array<{ id: string; name: string }>;
  preferences: {
    transmission: string | null;
    language: string | null;
    gender_preference: string | null;
    test_centre: string | null;
  };
  decision: "booked" | "sent" | "declined" | null;
  decided_at: string | null;
  decided_by: string | null;
  /** Absent before the 14 Dec API release; then read from `decision`. */
  outcome?: RequestOutcome;
  /** When it left the desk; null while waiting. */
  closed_at?: string | null;
}

export interface RequestsResponse {
  generated_at: string;
  organisations: Array<{ id: string; name: string; request_routing: RequestRouting }>;
  waiting: RequestSummary[];
  decided: RequestSummary[];
}

export interface DeskCandidate {
  instructor_id: string;
  name: string;
  available: boolean;
  unavailable_reason: "busy" | "no_lesson_type" | null;
  warnings: DeskWarning[];
  recommended: boolean;
  current: boolean;
  learner_chose: boolean;
  miles: number | null;
  distance_from: { kind: "previous_lesson" | "test_centre"; label: string | null; at: string | null } | null;
  previous_lesson: { ends_at: string; label: string | null } | null;
  next_lesson: { starts_at: string; label: string | null; miles_from_pickup: number | null } | null;
  lessons_that_day: number;
  price_pence: number | null;
}

export type DayItemKind = "lesson" | "request" | "private" | "block" | "event" | "routine" | "sick";

export interface DayItem {
  kind: DayItemKind;
  id: string | null;
  starts_at: string;
  ends_at: string;
  title: string;
  status?: string | null;
  pickup_label?: string | null;
  held_by_school?: boolean;
}

export interface SchoolDay {
  date: string;
  organisation: { id: string; name: string | null };
  instructors: Array<{
    instructor_id: string;
    name: string;
    working_hours: Array<{ start: string; end: string }>;
    items: DayItem[];
  }>;
}

/** A new time the school asked the learner to move a lesson to, and the learner's answer. */
export interface RescheduleOffer {
  id: string;
  status: "pending" | "accepted" | "declined" | "cancelled";
  new_starts_at: string;
  original_starts_at: string;
  note: string | null;
  resolved_by_timeout?: boolean;
}

/** A different pickup the school suggested, and the learner's answer to it. */
export interface PickupProposal {
  id: string;
  status: "pending" | "accepted" | "declined" | "cancelled";
  pickup_address: string;
  created_at: string;
  responded_at: string | null;
}

export interface RequestDetailResponse {
  request: RequestSummary;
  candidates: DeskCandidate[];
  day: SchoolDay;
  /** Absent from an API before 29 Dec 2026. */
  pickup_proposal?: PickupProposal | null;
  /** The new time the school asked the learner for, and their answer. Absent from an API before 30 Dec 2026. */
  reschedule_offer?: RescheduleOffer | null;
}

const WARNING_TEXT: Record<DeskWarning, string> = {
  manual_only: "Manual car only",
  automatic_only: "Automatic car only",
  outside_area: "Outside their area",
  language: "Doesn't list the learner's language",
};

export function warningText(warning: DeskWarning): string {
  return WARNING_TEXT[warning] ?? warning;
}

/** "0.5 miles", "12 miles", or null without a distance. */
export function milesText(miles: number | null | undefined): string | null {
  if (miles == null || !Number.isFinite(miles)) return null;
  if (miles < 0.1) return "next door";
  const value = miles < 10 ? miles.toFixed(1).replace(/\.0$/, "") : String(Math.round(miles));
  return `${value} ${value === "1" ? "mile" : "miles"}`;
}

/** Minutes after London midnight for an instant, or for "HH:MM". */
export function londonMinutes(value: string): number {
  if (/^\d{2}:\d{2}/.test(value)) {
    const [h, m] = value.split(":").map(Number);
    return h! * 60 + m!;
  }
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

/** The request's outcome, from the API or (before #820) from the school's decision. */
export function requestOutcome(summary: Pick<RequestSummary, "outcome" | "decision" | "waiting">): RequestOutcome {
  if (summary.outcome) return summary.outcome;
  if (summary.decision) return summary.decision;
  return summary.waiting ? "waiting" : "closed";
}

/** Whether the outcome is bad news for the learner, for the list's colour. */
export function outcomeTone(outcome: RequestOutcome): "good" | "warn" | "muted" {
  if (outcome === "booked" || outcome === "sent") return "good";
  if (outcome === "lapsed" || outcome === "declined") return "warn";
  return "muted";
}

/** The outcome, in the school's words, for the list of decided requests and a request's page. */
export function decisionText(summary: Pick<RequestSummary, "decision" | "instructor" | "status" | "waiting"> & { outcome?: RequestOutcome }): string {
  switch (requestOutcome(summary)) {
    case "booked":
      return `Booked with ${summary.instructor.name}`;
    case "sent":
      return summary.status === "confirmed" ? `${summary.instructor.name} accepted` : `Sent to ${summary.instructor.name}`;
    case "declined":
      return "Declined";
    case "learner_cancelled":
      return "The learner cancelled it";
    case "cancelled":
      return "Cancelled";
    case "lapsed":
      return "Lapsed: nobody decided in time";
    case "closed":
      return "Closed";
    case "waiting":
      return "Waiting for you";
  }
}

/**
 * What the learner paid, as the Requests pages write it. A lesson paid with
 * hours is a £0 booking, so its own price says nothing: the trial or block is
 * named with what was paid for it.
 */
export function requestPriceText(request: Pick<RequestSummary, "price_pence" | "paid_with" | "lesson">): string {
  const paid = request.paid_with;
  if (!paid) return gbp(request.price_pence);
  const name = paid.name || "lesson hours";
  if (paid.price_pence == null) return `Paid with ${name}`;
  // A trial is the whole purchase: its price is this lesson's price.
  const whole = paid.minutes_total != null && paid.minutes_total === request.lesson?.duration_minutes;
  return whole ? `${gbp(paid.price_pence)} paid · ${name}` : `Paid with ${name} (${gbp(paid.price_pence)})`;
}

/** What the school reads once it has declined, with what happened to the learner's money. */
export function declinedText(learner: string, body: unknown): string {
  const refund = (body as { refund?: { status?: string; amount_pence?: number } | null } | null)?.refund;
  if (!refund || !refund.amount_pence) return `Declined. ${learner} has been told.`;
  const amount = gbp(refund.amount_pence);
  return refund.status === "refunded"
    ? `Declined. ${amount} is going back to ${learner}'s card, and they have been told.`
    : `Declined, but the ${amount} refund didn't go through. Refund ${learner} from your Stripe dashboard.`;
}
