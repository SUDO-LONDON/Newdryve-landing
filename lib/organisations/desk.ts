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
 *   GET    /v1/school-desk/calendar?from=&days=  the school's day or week (ADR-109)
 *   GET    /v1/school-desk/learners[?q=]     the school's learners, or a search
 *   POST   /v1/school-desk/learners          add a caller to the school's list
 *   DELETE /v1/school-desk/learners/:id      take them off it
 *   POST   /v1/school-desk/learner-packages  sell hours with no lesson held
 *   GET    /v1/school-desk/learner-packages  the hours sold, read only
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
  category_label?: string;
  transmission?: "manual" | "auto" | null;
  lesson_times_label?: string | null;
  price_pence?: number | null;
  valid_months?: number;
  /** Where it is sold, in the school's words. */
  postcode_areas?: string | null;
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

/** One of the school's learners (ADR-109): an account or a caller, with what is booked, held and left. */
export interface DeskLearner {
  key: string;
  name: string;
  has_account: boolean;
  phone_last_digits: string | null;
  phone_e164: string | null;
  pickup_postcode: string | null;
  transmission: "manual" | "auto" | null;
  last_activity_at: string | null;
  upcoming: Array<{ booking_id: string; starts_at: string; when_label: string; instructor_first_name: string; status: string }>;
  waiting_to_confirm: Array<{ hold_id: string; starts_at: string; when_label: string; instructor_first_name: string; expires_at: string }>;
  hours: Array<{ name: string; hours_left_label: string; expires_at: string | null }>;
}

export interface DeskLearnersResponse {
  items: DeskLearner[];
}

/** A learner added to the school's list. */
export interface DeskLearnerAdded {
  learner: { id: string; key: string; name: string; phone_e164: string; pickup_postcode: string | null; transmission: "manual" | "auto" | null };
  already_listed: boolean;
}

/** Hours the school sold, as the operator's Packages page reads them (no price). */
export interface SoldHours {
  id: string;
  name: string;
  category_label: string;
  learner_name: string;
  has_account: boolean;
  phone_last_digits: string | null;
  hours_total_label: string;
  hours_left_label: string;
  minutes_left: number;
  expires_at: string | null;
  state: "active" | "used_up" | "expired" | "voided";
  sold_on: string;
}

export interface SoldHoursResponse {
  items: SoldHours[];
}

/** A UK mobile as the office would say it: 07700 900123. */
export function nationalMobile(e164: string | null | undefined): string {
  if (!e164) return "";
  if (!e164.startsWith("+44")) return e164;
  const national = `0${e164.slice(3)}`;
  return `${national.slice(0, 5)} ${national.slice(5)}`;
}

/** The preferences a caller gives, as the slots query and the hold body take them. */
export interface CallerPreferences {
  lesson_type_code: string;
  transmission?: "manual" | "auto";
  instructor_id?: string;
  pickup_postcode?: string;
  /** Where the lesson starts, in full. Sent with the hold, never in the slots query. */
  pickup_address?: string;
  lesson_times: DeskLessonTime[];
}

/** What the office is told when the pickup is not a full address. */
export const PICKUP_ADDRESS_HELP = "Type the full address with the postcode, like 12 Unthank Road, Norwich NR2 2PA.";

/**
 * Where a lesson starts: a full address with a whole UK postcode in it (the
 * owner's decision, 15 Dec 2026), as WhatsApp reads it (`pickupAddressOf` in
 * the API's assistant). The postcode finds instructors near it; the address
 * becomes the booking's pickup. Null for a postcode alone or no postcode.
 */
export function pickupAddressOf(value: string): { address: string; postcode: string } | null {
  const address = value.replace(/\s+/g, " ").trim().replace(/[,\s]+$/, "");
  if (address.length > 300) return null;
  const match = /\b([A-Z]{1,2}[0-9][A-Z0-9]?) ?([0-9][A-Z]{2})\b/i.exec(address);
  if (!match) return null;
  const before = address.slice(0, match.index).replace(/[,\s]+$/, "");
  if (before.replace(/[^a-z0-9]/gi, "").length < 4) return null;
  const postcode = `${match[1]!.toUpperCase()} ${match[2]!.toUpperCase()}`;
  return { address: `${address.slice(0, match.index)}${postcode}${address.slice(match.index + match[0].length)}`, postcode };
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
