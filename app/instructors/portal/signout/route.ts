import { NextResponse } from "next/server";
import { createOrganisationSupabaseServerClient } from "@/lib/organisations/supabase-server";

export async function POST() {
  // This browser only. The default signs the instructor out of the app on their phone too.
  await (await createOrganisationSupabaseServerClient()).auth.signOut({ scope: "local" });
  // Relative: behind the landing router request.url is Next's own internal address.
  return new NextResponse(null, { status: 303, headers: { location: "/instructors/portal/login", "cache-control": "no-store" } });
}
