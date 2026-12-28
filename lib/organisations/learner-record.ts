/**
 * One learner's whole record (Newdryve ADR-136, `GET /v1/school-desk/learner-record`):
 * the shapes the API sends and the words the page uses. Client-safe.
 */

import type { StatusTone } from "@/components/organisations/ui";

export type NoteKind = "note" | "call" | "email";

export interface LearnerNote {
  id: string;
  kind: NoteKind;
  body: string;
  created_at: string;
  author_name: string | null;
  can_delete: boolean;
}

export interface LearnerLesson {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  lesson_type: string | null;
  instructor_name: string;
  pickup_address: string | null;
  cancellation_reason: string | null;
  paid_with_hours: boolean;
  booked_on: string;
  /** Admins only, with the two below. */
  price_pence?: number;
  paid_pence?: number;
  instructor_note?: string | null;
}

export interface LearnerRecord {
  learner: {
    key: string;
    name: string;
    has_account: boolean;
    phone_e164: string | null;
    email: string | null;
    age: number | null;
    home_address: string | null;
    pickup_address: string | null;
    pickup_postcode: string | null;
    transmission: string | null;
    since: string | null;
  };
  about: {
    about_me: string | null;
    experience: string | null;
    goal: string | null;
    confidence: string | null;
    lesson_times: string[];
    languages: string[];
    test_centres: string[];
    theory_passed_on: string | null;
  } | null;
  lessons: LearnerLesson[];
  hours: Array<{ id: string; name: string; hours_total_label: string; hours_left_label: string; state: string; expires_at: string | null; sold_on: string; price_pence?: number }>;
  messages: Array<{ id: string; at: string; channel: string; title: string; status: string }>;
  notes: LearnerNote[];
  enquiries?: Array<{ id: string; created_at: string; topic: string | null; message: string | null }>;
}

/** The page for one learner: `key` is the list entry's. */
export const learnerHref = (key: string) => `/organisations/students/${encodeURIComponent(key)}`;
/** The same page, found from one of their lessons. */
export const lessonLearnerHref = (bookingId: string) => `/organisations/students/lesson/${encodeURIComponent(bookingId)}`;

const LEARNER_KEY = /^(p:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|n:\+[1-9]\d{6,14})$/i;

/** A learner's key from the address, or null. Next leaves a route param percent-encoded. */
export function learnerKeyOrNull(param: string): string | null {
  try {
    const key = decodeURIComponent(param);
    return LEARNER_KEY.test(key) ? key : null;
  } catch {
    return null;
  }
}

// The app's own words for the sign-up answers; an older account already has words.
const WORDS: Record<string, string> = {
  never_driven: "Never driven",
  some_informal: "Some informal experience",
  had_lessons: "Had lessons before",
  returning: "Returning driver",
  pass_asap: "Pass test ASAP",
  build_confidence: "Build confidence",
  own_pace: "Learn at own pace",
  confident: "Confident",
  bit_nervous: "A bit nervous",
  very_nervous: "Very nervous",
  weekday_daytime: "Weekday daytime",
  weekday_evening: "Weekday evenings",
  weekend: "Weekends",
  manual: "Manual",
  auto: "Automatic",
  sms: "Text",
  whatsapp: "WhatsApp",
  push: "App notification",
  email: "Email",
  used_up: "Used up",
  expired: "Expired",
  voided: "Cancelled",
};
export const words = (value: string | null | undefined): string => (value ? WORDS[value] ?? value : "");

export const NOTE_KINDS: Array<{ value: NoteKind; label: string }> = [
  { value: "note", label: "Note" },
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
];

export function lessonStatus(status: string): { label: string; tone: StatusTone } {
  if (status === "completed") return { label: "Done", tone: "mint" };
  if (status === "confirmed") return { label: "Booked", tone: "mint" };
  if (status === "in_progress") return { label: "Happening now", tone: "mint" };
  if (status === "pending") return { label: "Waiting for an answer", tone: "amber" };
  if (status === "no_show") return { label: "No-show", tone: "red" };
  if (status === "cancelled_by_student") return { label: "Cancelled by learner", tone: "grey" };
  if (status === "cancelled_by_instructor") return { label: "Cancelled by instructor", tone: "grey" };
  if (status === "late_cancelled") return { label: "Cancelled late", tone: "grey" };
  if (status.startsWith("cancelled")) return { label: "Cancelled", tone: "grey" };
  const plain = status.replace(/_/g, " ");
  return { label: plain.charAt(0).toUpperCase() + plain.slice(1), tone: "grey" };
}

/** Lessons still to come, soonest first, and the rest, latest first. */
export function splitLessons(lessons: LearnerLesson[], now: number): { ahead: LearnerLesson[]; past: LearnerLesson[] } {
  const isAhead = (l: LearnerLesson) => Date.parse(l.ends_at) > now && ["pending", "confirmed", "in_progress"].includes(l.status);
  return { ahead: lessons.filter(isAhead).reverse(), past: lessons.filter((l) => !isAhead(l)) };
}
