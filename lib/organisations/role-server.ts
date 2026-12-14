import "server-only";

import { portalRoleOf, type PortalRole } from "@/lib/organisations/role";
import { createOrganisationSupabaseServerClient } from "@/lib/organisations/supabase-server";

/** The signed-in login's portal role, from the session cookie (no round trip). */
export async function getPortalRole(): Promise<PortalRole> {
  const supabase = await createOrganisationSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return portalRoleOf(session?.user.app_metadata);
}
