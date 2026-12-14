import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/organisations/PortalShell";
import { Card, Pill, StatusPill } from "@/components/organisations/ui";
import { OrganisationPortalApiError, loadOrganisationPortal } from "@/lib/organisations/api";
import { assertOrganisationPortalEnv } from "@/lib/organisations/env";
import { getChosenSchool } from "@/lib/organisations/school";
import { safePortalNext } from "@/lib/organisations/scope";
import { getOrganisationAccessToken } from "@/lib/organisations/supabase-server";

export const metadata: Metadata = { title: "Choose a school" };
export const dynamic = "force-dynamic";

/**
 * The school picker. A Newdryve super admin, and an admin of several schools
 * on the pages that work on one at a time, must say which school; the API
 * answers 422 `organisation_required` until they do (issue 499). The choice is
 * kept for this browser until they change it or sign out.
 */
export default async function ChooseSchoolPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; next?: string }>;
}) {
  assertOrganisationPortalEnv();
  const token = await getOrganisationAccessToken();
  if (!token) redirect("/organisations/login");
  const { reason, next: rawNext } = await searchParams;
  const next = safePortalNext(rawNext);

  let data;
  try {
    data = await loadOrganisationPortal(token);
  } catch (error) {
    if (error instanceof OrganisationPortalApiError && error.status === 401) redirect("/organisations/login");
    if (error instanceof OrganisationPortalApiError && error.status === 403) redirect("/organisations/denied");
    throw error;
  }
  if (!data.organisations.length) redirect("/organisations/denied");
  const current = await getChosenSchool();
  const schools = [...data.organisations].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeading title="Choose a school">
        {reason === "stale"
          ? "The school you were looking at is no longer available to this login. Choose another."
          : reason === "required"
            ? "This page shows one school at a time. Choose the school to open; you can change it from the header at any time."
            : "Choose the school the portal shows. You can change it at any time."}
      </PageHeading>
      <Card as="div" pad="px-5 py-1">
        <ul className="divide-y-[1.5px] divide-line">
          {schools.map((school) => (
            <li key={school.id}>
              <form action="/organisations/api/school" method="post" className="flex flex-wrap items-center justify-between gap-3 py-4">
                <input type="hidden" name="organisation_id" value={school.id} />
                <input type="hidden" name="next" value={next} />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="text-base font-semibold leading-[21px]">{school.name}</p>
                    {school.id === current ? <StatusPill label="Open now" tone="mint" /> : null}
                    {school.status !== "active" ? (
                      <StatusPill label={school.status.charAt(0).toUpperCase() + school.status.slice(1)} tone="amber" />
                    ) : null}
                  </div>
                  <p className="text-sm leading-5 text-fg2">
                    {school.members.length} instructor{school.members.length === 1 ? "" : "s"}
                  </p>
                </div>
                <Pill type="submit" variant="secondary" small>
                  Open {school.name}
                </Pill>
              </form>
            </li>
          ))}
        </ul>
      </Card>
      {reason !== "required" && schools.length > 1 ? (
        <form action="/organisations/api/school" method="post" className="mt-4">
          <input type="hidden" name="next" value={next} />
          <Pill type="submit" variant="outline" small>
            Show all my schools together
          </Pill>
        </form>
      ) : null}
    </>
  );
}
