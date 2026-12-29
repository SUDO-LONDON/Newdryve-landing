/**
 * Who is signed in to the school portal (Newdryve ADR-109): a school's
 * operator sees only Calendar, Students, Requests, Enquiries, Packages and
 * Orders; a school admin (or a super admin) sees the whole portal. Read from the session's app metadata,
 * which only the API sets; every API call still checks the role itself, so
 * this decides only what the portal shows. Client-safe.
 */

export type PortalRole = "operator" | "admin";

/** The operator's home, and where they land on any page that is not theirs. */
export const OPERATOR_HOME = "/organisations/calendar";

export function portalRoleOf(appMetadata: Record<string, unknown> | null | undefined): PortalRole {
  return appMetadata?.role === "organisation_operator" ? "operator" : "admin";
}
