/**
 * Lessons to reassign (Newdryve ADR-091, `docs/contracts/school-packages.md`):
 * lessons still to come, paid with the school's hours, whose instructor has
 * left the school, or whose instructor's seat is paused when the lesson starts
 * (ADR-109, Newdryve #807/#875). The school gives each to another of its
 * instructors, or leaves it. Client-safe types and helpers.
 *
 *   GET  /v1/organisations/me/lessons-to-reassign               soonest first, up to 500
 *   POST /v1/organisations/me/lessons-to-reassign/:id/assign    { instructor_id, organisation_id? }
 *
 * The list carries first names and the pickup district only, never a price.
 * The lesson keeps its time, pickup, £0 and package; a confirmed one stays
 * confirmed, a pending one goes to the new instructor to accept.
 */

/** Why a lesson is on the list. Absent before the 14 Dec API release, when every one was a leaver's. */
export type ReassignReason = "instructor_left" | "seat_paused";

export interface LessonToReassign {
  booking_id: string;
  reason?: ReassignReason | (string & {});
  status: "pending" | "confirmed" | string;
  starts_at: string;
  ends_at: string;
  minutes: number;
  learner_first_name: string | null;
  former_instructor_first_name: string | null;
  pickup_district: string | null;
  package: { name: string; transmission: "manual" | "auto" | null | string } | null;
}

export interface LessonsToReassignResponse {
  organisation_id: string;
  items: LessonToReassign[];
}

/** An instructor the school can give a lesson to: an active member, from the school's day. */
export interface ReassignMember {
  instructor_id: string;
  name: string;
}

/** The API's refusals (`packages.ts`), in the school's words. Anything else shows the API's own message. */
export const REASSIGN_ERROR_TEXT: Record<string, string> = {
  slot_no_longer_free: "That instructor isn't free then. Choose someone else.",
  booking_request_expired: "This lesson starts too soon to change its instructor.",
  reschedule_pending: "A move request is waiting on this lesson. Try again once it is answered.",
  lesson_not_reassignable: "This lesson has changed or already has a new instructor.",
  instructor_not_in_organisation: "That instructor can't take lessons for your school right now.",
  lesson_type_not_offered: "That instructor doesn't teach this lesson at this length.",
  package_transmission: "This learner's hours are for a car that instructor doesn't teach. Choose someone else.",
};

/** Refusals after which the list is out of date and is read again. */
export const REASSIGN_REFRESH_CODES = new Set(["lesson_not_reassignable"]);

/** "60 min", "1 h 30 min", "2 h". */
export function lessonLength(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** "10 hours intro · manual", or what is known of it. */
export function packageText(pkg: LessonToReassign["package"]): string | null {
  if (!pkg) return null;
  const car = pkg.transmission === "auto" ? "automatic" : pkg.transmission === "manual" ? "manual" : null;
  return [pkg.name, car].filter(Boolean).join(" · ");
}

/** "Confirmed" stays confirmed with the new instructor; a request goes to them to accept. */
export function statusText(status: string): string {
  if (status === "confirmed") return "Booked";
  if (status === "pending") return "Request, not yet accepted";
  return status;
}

/** What the school is told once a lesson has a new instructor. */
export function assignedText(lesson: LessonToReassign, to: ReassignMember): string {
  const learner = lesson.learner_first_name ?? "The learner";
  return lesson.status === "pending"
    ? `Sent to ${to.name} to accept. ${learner} has been told it is now with them.`
    : `Given to ${to.name}. ${learner} and ${to.name} have been told.`;
}

/**
 * Why the lesson needs a new instructor, and what happens if the school
 * leaves it: a leaver's lesson stays without one, a paused seat's lesson goes
 * back to its instructor once the pause ends.
 */
export function reasonText(lesson: Pick<LessonToReassign, "reason" | "former_instructor_first_name">): { tag: string; detail: string } {
  const who = lesson.former_instructor_first_name;
  if (lesson.reason === "seat_paused") {
    return {
      tag: "Seat paused",
      detail: who
        ? `${who}'s seat is paused. Leave it and it stays with ${who} once the pause ends.`
        : "Their instructor's seat is paused. Leave it and it stays with them once the pause ends.",
    };
  }
  return {
    tag: "Left the school",
    detail: who ? `${who} has left your school.` : "Their instructor has left your school.",
  };
}

