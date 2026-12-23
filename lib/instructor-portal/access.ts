/**
 * Who the instructor portal (/instructors/portal) is for: instructors in
 * Chilled Driving Tuition (the owner's request of 23 Dec 2026). Another
 * school's instructors are let in by adding the school here. Client-safe.
 *
 * This decides only who sees the pages. Every figure comes from the
 * instructor's own API routes, which only ever answer with their own.
 */

export const PORTAL_SCHOOLS: readonly string[] = ["909cf12e-6223-40b8-bbc5-1a1ef5f37f2e"];

export const PORTAL_HOME = "/instructors/portal";

export interface InstructorMe {
  profile: { role: string; display_name?: string | null; email?: string | null };
  instructor: { id: string } | null;
  organisation: { id: string; name: string | null } | null;
}

export function mayUsePortal(me: InstructorMe): boolean {
  return me.profile?.role === "instructor" && Boolean(me.instructor) && PORTAL_SCHOOLS.includes(me.organisation?.id ?? "");
}

/** Where to go after signing in: a page of this portal, never anywhere else. */
export function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !/^\/instructors\/portal(\/(bookings|sales|expenses))?(\?[\w=&-]*)?$/.test(next)) return PORTAL_HOME;
  return next;
}
