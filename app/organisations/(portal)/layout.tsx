import { redirect } from "next/navigation";
import PortalShell from "@/components/organisations/PortalShell";
import { assertOrganisationPortalEnv } from "@/lib/organisations/env";
import { portalRoleOf } from "@/lib/organisations/role";
import { getChosenSchool } from "@/lib/organisations/school";
import { createOrganisationSupabaseServerClient, getOrganisationAccessToken } from "@/lib/organisations/supabase-server";

export const dynamic = "force-dynamic";

/** Every signed-in portal page. The login and denied pages sit outside it. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  assertOrganisationPortalEnv();
  if (!(await getOrganisationAccessToken())) redirect("/organisations/login");
  // The email is for the header only: the session already holds it, and the
  // API checks the token on every page read. getUser() would be one more
  // round trip to Supabase before any tab could render.
  const supabase = await createOrganisationSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const schoolChosen = Boolean(await getChosenSchool());
  // ADR-109: an operator's portal is Calendar, Students, Packages and Orders only.
  const role = portalRoleOf(session?.user.app_metadata);
  return (
    <PortalShell email={session?.user.email ?? null} schoolChosen={schoolChosen} role={role}>
      {children}
    </PortalShell>
  );
}
