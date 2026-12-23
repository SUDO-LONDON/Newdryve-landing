import { redirect } from "next/navigation";
import PortalLogin from "@/components/instructor-portal/PortalLogin";
import { safeNext } from "@/lib/instructor-portal/access";
import { assertOrganisationPortalEnv } from "@/lib/organisations/env";
import { createOrganisationSupabaseServerClient } from "@/lib/organisations/supabase-server";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; ended?: string }> }) {
  assertOrganisationPortalEnv();
  const params = await searchParams;
  const next = safeNext(params.next);
  const { data: { user } } = await (await createOrganisationSupabaseServerClient()).auth.getUser();
  // A session the API refused shows the form, rather than bouncing between the two pages.
  if (user && !params.ended) redirect(next);
  return <PortalLogin next={next} />;
}
