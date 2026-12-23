import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { NEWDRYVE_API_ORIGIN, assertOrganisationPortalEnv } from "@/lib/organisations/env";
import { apiError } from "@/lib/organisations/http";
import { getOrganisationAccessToken } from "@/lib/organisations/supabase-server";
import { mayUsePortal, PORTAL_HOME, type InstructorMe } from "@/lib/instructor-portal/access";
import { diaryChunks, type Diary } from "@/lib/instructor-portal/diary";

/** Read one of the instructor's own API routes for a page. No session goes to sign in; a login that isn't an instructor's to the denied page. */
export async function portalRead<T>(path: string): Promise<T> {
  assertOrganisationPortalEnv();
  const token = await getOrganisationAccessToken();
  if (!token) redirect(`${PORTAL_HOME}/login`);
  let response: Response;
  try {
    response = await fetch(`${NEWDRYVE_API_ORIGIN}${path}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error("Could not reach Newdryve.");
  }
  if (response.status === 401) redirect(`${PORTAL_HOME}/login?ended=1`);
  if (response.status === 403) redirect(`${PORTAL_HOME}/denied`);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(apiError(body, response.status, "Could not load this page.").message);
  return body as T;
}

/** The signed-in instructor, once per page. Anyone the portal isn't for goes to the denied page. */
export const requireInstructor = cache(async (): Promise<InstructorMe> => {
  const me = await portalRead<InstructorMe>("/v1/me");
  if (!mayUsePortal(me)) redirect(`${PORTAL_HOME}/denied`);
  return me;
});

/** The diary between two dates. The API answers 31 days at a time, so a month's page takes two reads. */
export async function loadDiary(from: string, to: string): Promise<Diary> {
  const parts = await Promise.all(diaryChunks(from, to).map(([a, b]) => portalRead<Diary>(`/v1/admin/diary?from=${a}&to=${b}`)));
  return { from, to, days: parts.flatMap((part) => part.days) };
}
