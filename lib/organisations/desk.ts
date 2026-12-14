/**
 * The school desk (Newdryve `docs/contracts/school-desk.md`, ADR-108): a
 * caller rings, the office finds the earliest time one of the school's
 * instructors is free, holds it, and the caller is texted a link to confirm.
 * A school admin uses it here as an operator does on WhatsApp. Client-safe.
 *
 *   GET    /v1/school-desk/me                 the school, its instructors and what they teach
 *   GET    /v1/school-desk/slots?…            the earliest free times for a caller's preferences
 *   GET    /v1/school-desk/packages?phone=    what the school sells, and the caller's hours
 *   POST   /v1/school-desk/holds              hold a time and text the caller
 *   GET    /v1/school-desk/holds?status=held  every time held at the school
 *   POST   /v1/school-desk/holds/:id/resend   a fresh link, texted again
 *   DELETE /v1/school-desk/holds/:id          let the time go
 */

export const LESSON_TYPE_LABELS: Record<string, string> = {
  "1h": "1 hour lesson",
  "90m": "1.5 hour lesson",
  "2h": "2 hour lesson",
  mock_test: "Mock test",
};

export const DESK_LESSON_TIMES = [
  { value: "weekday_daytime", label: "Weekday daytimes" },
  { value: "weekday_evening", label: "Weekday evenings" },
  { value: "weekend", label: "Weekends" },
] as const;
export type DeskLessonTime = (typeof DESK_LESSON_TIMES)[number]["value"];

export interface DeskSchool {
  organisation: { id: string; name: string };
  instructors: Array<{ id: string; first_name: string; transmissions: string[]; gender: string | null }>;
  lesson_type_codes: string[];
  transmissions: string[];
}

export interface DeskSlot {
  starts_at: string;
  ends_at: string;
  when_label: string;
  instructor_id: string;
  instructor_first_name: string;
  price_pence: number | null;
}

export interface DeskSlotsResponse {
  slots: DeskSlot[];
  search_until: string;
  pickup: { postcode: string | null; located: boolean };
}

export interface DeskPackage {
  id: string;
  name: string;
  hours_label?: string;
}

export interface DeskBalance {
  id: string;
  name: string;
  hours_left_label?: string;
  minutes_left?: number;
}

export interface DeskPackagesResponse {
  packages: DeskPackage[];
  balances: DeskBalance[];
}

export interface DeskHold {
  id: string;
  status: "held" | "claimed" | "expired" | "cancelled";
  starts_at: string;
  ends_at: string;
  when_label: string;
  lesson_type_code: string;
  instructor_id: string;
  instructor_first_name: string | null;
  learner_name: string;
  expires_at: string;
  link_sent_at: string | null;
  paid_with_package: boolean;
  created_at: string;
  held_by_you?: boolean;
  held_by_name?: string | null;
}

export interface DeskHoldsResponse {
  items: DeskHold[];
}

export interface DeskHoldMade {
  hold: DeskHold;
  claim_url: string;
  texted: boolean;
  price_pence: number;
  package: { name: string; hours_left_label: string } | null;
}

/** The preferences a caller gives, as the slots query and the hold body take them. */
export interface CallerPreferences {
  lesson_type_code: string;
  transmission?: "manual" | "auto";
  instructor_id?: string;
  pickup_postcode?: string;
  lesson_times: DeskLessonTime[];
}

/** The query string for the earliest times. Only these keys ever reach the API. */
export function slotsQuery(prefs: CallerPreferences, after?: string): string {
  const params = new URLSearchParams({ lesson_type_code: prefs.lesson_type_code, limit: "6" });
  if (prefs.transmission) params.set("transmission", prefs.transmission);
  if (prefs.instructor_id) params.set("instructor_id", prefs.instructor_id);
  if (prefs.pickup_postcode?.trim()) params.set("pickup_postcode", prefs.pickup_postcode.trim());
  if (prefs.lesson_times.length) params.set("lesson_times", prefs.lesson_times.join(","));
  if (after) params.set("after", after);
  return params.toString();
}

const SLOT_KEYS = ["lesson_type_code", "transmission", "instructor_id", "pickup_postcode", "lesson_times", "after", "limit", "organisation_id"];

/** A browser's slots query, cut down to the keys the API takes. */
export function safeSlotsQuery(search: URLSearchParams): string {
  const out = new URLSearchParams();
  for (const key of SLOT_KEYS) {
    const value = search.get(key);
    if (value && value.length <= 300) out.set(key, value);
  }
  return out.toString();
}

/** A UK mobile as typed (07700 900123, +44 7700 900123), or null when it can't be one. */
export function ukMobile(input: string): string | null {
  const compact = input.replace(/[\s().-]/g, "");
  const national = compact.startsWith("+44") ? `0${compact.slice(3)}` : compact.startsWith("0044") ? `0${compact.slice(4)}` : compact;
  return /^07\d{9}$/.test(national) ? `+44${national.slice(1)}` : null;
}
