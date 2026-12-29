/**
 * Shapes returned by the school portal's API routes
 * (backend/src/modules/organisations/insights.ts and invoices.ts).
 * Kept client-safe: no server imports, so components can use them.
 */

import type { FeeMode, InvoiceHoldReason, RateCard } from "@/lib/organisations/fees";

export interface OrgRef {
  id: string;
  name: string;
}

export interface Interval {
  from: string;
  to: string;
}

export type LiveStatusCode =
  | "in_lesson"
  | "wrapping_up"
  | "taking_payment"
  | "payment_issue"
  | "checking_in"
  | "running_late"
  | "lesson_due"
  | "busy"
  | "free"
  | "clocked_out"
  | "off";

export interface ClockDay {
  date: string;
  state: "none" | "in" | "out";
  first_in_at: string | null;
  last_out_at: string | null;
  clocked_minutes: number;
}

export interface LiveInstructor {
  instructor_id: string;
  organisation_id: string;
  name: string;
  phone: string | null;
  status: {
    code: LiveStatusCode;
    label: string;
    detail: string | null;
    booking_id: string | null;
    free_from: string | null;
    free_until: string | null;
    free_windows: Interval[];
    working_windows: Interval[];
    clock: ClockDay;
  };
  lessons_today: Array<{ id: string; starts_at: string; ends_at: string; status: string; learner_name: string }>;
  blocks_today: Array<{ starts_at: string; ends_at: string; label: string }>;
  next_lesson: { id: string; starts_at: string; learner_name: string } | null;
  /** Lesson requests the instructor has not answered yet (ADR-071). Absent from an older API. */
  pending_requests?: { count: number; oldest_at: string | null };
  /**
   * Diary on WhatsApp (ADR-070/071): linked, and when they answered "All good"
   * to this morning's diary check (null if not today). Never the conversation.
   */
  assistant?: { linked: boolean; diary_confirmed_at: string | null };
}

export interface LiveResponse {
  generated_at: string;
  date: string;
  organisations: OrgRef[];
  instructors: LiveInstructor[];
}

export interface TimesheetDay {
  date: string;
  lesson_minutes: number;
  lessons: number;
  no_shows: number;
  cancelled_by_instructor: number;
  cancelled_by_learner: number;
  revenue_pence: number;
  /** Completed lessons paid with hours (a trial or block): in `lessons`, never in revenue_pence. */
  prepaid_lessons?: number;
  /** What those lessons are worth; paid for when the hours were bought. */
  prepaid_value_pence?: number;
  clocked_minutes: number;
  first_in_at: string | null;
  last_out_at: string | null;
}

export interface TimesheetInstructor {
  instructor_id: string;
  organisation_id: string;
  name: string;
  week_start: string;
  days: TimesheetDay[];
  totals: Omit<TimesheetDay, "date" | "first_in_at" | "last_out_at">;
}

export interface TimesheetResponse {
  week_start: string;
  organisations: OrgRef[];
  instructors: TimesheetInstructor[];
}

export interface AttentionFlag {
  code: "gone_quiet" | "instructor_cancels";
  severity: "watch" | "act";
  label: string;
}

export interface LearnerRow {
  instructor_id: string;
  student_id: string;
  organisation_id: string | null;
  instructor_name: string;
  learner_name: string;
  lessons: number;
  completed_minutes: number;
  last_lesson_at: string | null;
  next_lesson_at: string | null;
  days_since_last_lesson: number | null;
  instructor_cancellations: number;
  learner_cancellations: number;
  no_shows: number;
  learner_cancelled_last: boolean;
  flags: AttentionFlag[];
  days: Array<{ date: string; minutes: number; instructor_cancelled: number; learner_cancelled: number; no_show: number }>;
  nudges: number;
  last_nudged_at: string | null;
}

/** One of two lessons a learner holds at the same time (Newdryve #787). */
export interface OverlappingLesson {
  booking_id: string;
  instructor_id: string;
  instructor_name: string;
  organisation_id: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
}

export interface LessonOverlap {
  student_id: string;
  learner_name: string;
  /** The earlier lesson first. */
  lessons: [OverlappingLesson, OverlappingLesson];
  overlap_starts_at: string;
  overlap_ends_at: string;
  overlap_minutes: number;
  /** Both lessons are completed: nothing to move, only to check. */
  past: boolean;
}

export interface LearnersResponse {
  generated_at: string;
  weeks: number;
  organisations: OrgRef[];
  instructors: Array<{ instructor_id: string; organisation_id: string; name: string }>;
  learners: LearnerRow[];
  /** Pairs of one learner's lessons that overlap. Missing from an older API. */
  lesson_overlaps?: LessonOverlap[];
}

export type { FeeMode, InvoiceHoldReason } from "@/lib/organisations/fees";

export interface BillingSettings {
  organisation_id: string;
  fee_mode: FeeMode;
  amount_pence: number | null;
  percent_bps: number | null;
  /** The levy rules for fee_mode "rate_card"; null otherwise. */
  rate_card?: RateCard | null;
  payment_terms_days: number;
  bank_account_name: string | null;
  bank_sort_code: string | null;
  bank_account_number: string | null;
  invoice_from_name: string | null;
  invoice_from_address: string | null;
  invoice_notes: string | null;
  /** Who at Newdryve last set the fee terms, and when. Null until ops sets them. */
  fee_terms_set_by_email?: string | null;
  fee_terms_set_at?: string | null;
}

export interface BillingResponse {
  organisations: Array<{
    id: string;
    name: string;
    legal_name: string | null;
    billing: BillingSettings;
    /** Always false: Newdryve sets the fee terms. */
    fee_terms_editable?: boolean;
    /**
     * Why the school's invoices are held, or null (ADR-060): with no bank
     * details nothing is raised or emailed. Missing from an older API.
     */
    invoices_held?: InvoiceHoldReason | null;
  }>;
}

/** One billed lesson on a lead-fee or rate-card invoice. */
export interface InvoiceLineItem {
  booking_id: string;
  starts_at: string;
  minutes: number;
  /** What the lesson collected, net of refunds. The fee for lead_percent; for reference on lead_fixed. */
  basis_pence: number;
  fee_pence: number;
  /** rate_card: minutes of the learner's lessons before this one. */
  learner_minutes_before?: number;
  /** rate_card: how the fee was made up, e.g. "1h at £5.04/hour + 1h at £6.18/hour". */
  note?: string;
}

/**
 * What a notification is about. Joins and leaves come from the membership
 * trigger; sick days, instructor cancellations and no-shows from the API after
 * the instructor's action (QA L16); the learner's side of a lesson, blocks and
 * card disputes since #819/#879; a paused seat since #807. Open text: an
 * unknown kind still shows its title and body.
 */
export type OrganisationNotificationKind =
  | "instructor_joined"
  | "instructor_left"
  | "instructor_sick_day"
  | "lesson_cancelled_by_instructor"
  | "lesson_no_show"
  | "lesson_cancelled_by_learner"
  | "lesson_completed"
  | "learner_blocked"
  | "card_payment_disputed"
  | "card_payment_dispute_closed"
  | "seat_paused"
  | "sick_cover_plan"
  // A caller confirmed, or a time held at the Desk was let go (ADR-108).
  | "desk_hold_update"
  | (string & {});

/** The short tag the bell shows above a notification, or null for a kind it does not know. */
export function notificationKindLabel(kind: OrganisationNotificationKind): string | null {
  switch (kind) {
    case "instructor_joined":
      return "Joined";
    case "instructor_left":
      return "Left";
    case "instructor_sick_day":
      return "Off sick";
    case "lesson_cancelled_by_instructor":
      return "Lesson cancelled";
    case "lesson_no_show":
      return "No-show";
    case "lesson_cancelled_by_learner":
      return "Learner cancelled";
    case "lesson_completed":
      return "Lesson completed";
    case "learner_blocked":
      return "Learner blocked";
    case "card_payment_disputed":
      return "Card dispute";
    case "card_payment_dispute_closed":
      return "Dispute closed";
    case "seat_paused":
      return "Seat paused";
    case "sick_cover_plan":
      return "Cover plan";
    case "desk_hold_update":
      return "Desk";
    default:
      return null;
  }
}

/** GET /v1/organisations/me/notifications. */
export interface OrganisationNotification {
  id: string;
  organisation_id: string;
  kind: OrganisationNotificationKind;
  instructor_id: string | null;
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface NotificationsResponse {
  items: OrganisationNotification[];
  unread_count: number;
  next_offset: number | null;
}

export interface Invoice {
  id: string;
  organisation_id: string;
  instructor_id: string;
  number: string;
  period_start: string;
  period_end: string;
  lessons: number;
  lesson_minutes: number;
  revenue_pence: number;
  amount_pence: number;
  terms: {
    fee_mode: FeeMode;
    amount_pence: number | null;
    percent_bps: number | null;
    /** The card the invoice was worked out under (rate_card only). */
    rate_card?: RateCard | null;
    description: string;
    payment_terms_days: number;
    from_name: string;
    from_address: string | null;
    bank: { account_name: string; sort_code: string; account_number: string } | null;
    notes: string | null;
    organisation_name: string;
    instructor_name: string;
  };
  /** One line per billed lesson for the lead modes and rate_card; empty (or absent on older rows) otherwise. */
  line_items?: InvoiceLineItem[];
  status: "issued" | "paid" | "void";
  issued_at: string;
  due_on: string;
  paid_at: string | null;
  emailed_at: string | null;
}

/** GET /v1/organisations/me/test-results (backend docs/contracts/test-results.md). */
export interface TestResultSummary {
  tests: number;
  passes: number;
  /** Whole percent; null with no tests. */
  pass_rate: number | null;
  average_minors: number | null;
  average_majors: number | null;
}

export interface TestResult {
  id: string;
  organisation_id: string | null;
  instructor_id: string;
  instructor_name: string;
  learner_name: string;
  /** A learner on Newdryve, or the instructor's own private learner. */
  learner_kind: "newdryve" | "private";
  /** YYYY-MM-DD */
  test_date: string;
  /** Null when the instructor logged a plain pass or fail without the test sheet. */
  majors: number | null;
  minors: number | null;
  passed: boolean;
  /** Null when the instructor did not give it. */
  examiner_name: string | null;
  created_at: string;
}

/** A public pass rate: the last 12 months, duplicates out, 10+ results. */
export interface PassRate {
  tests: number;
  passes: number;
  /** Whole percent. */
  pass_rate: number;
  window_months: number;
  /** YYYY-MM-DD, the window's first day. */
  since: string;
}

/**
 * Whether the school shows its one combined pass rate on its listing, and the
 * rate the listing would show (Newdryve #781 §3, #902).
 */
export interface PublicPassRate {
  show_pass_rate: boolean;
  /** What the listing would show; null under `min_results` results in the window. */
  rate: PassRate | null;
  /** What the listing shows now: `rate` when switched on, else null. */
  shown: PassRate | null;
  min_results: number;
  window_months: number;
}

export interface TestResultsResponse {
  generated_at: string;
  /** `public_pass_rate` is absent before the 14 Dec API release. */
  organisations: Array<OrgRef & { public_pass_rate?: PublicPassRate }>;
  summary: TestResultSummary;
  results: TestResult[];
  /** More results exist than were sent (the newest 500 are). */
  truncated: boolean;
}
