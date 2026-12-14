import { NextResponse } from "next/server";
import { SCHOOL_COOKIE } from "@/lib/organisations/scope";
import { createOrganisationSupabaseServerClient } from "@/lib/organisations/supabase-server";

export async function POST() {
  const supabase = await createOrganisationSupabaseServerClient();
  await supabase.auth.signOut();
  // A relative Location: behind the landing router request.url is Next's own
  // internal address (https://localhost:4301), not the one the browser used.
  const response = new NextResponse(null, {
    status: 303,
    headers: { location: "/organisations/login", "cache-control": "no-store" },
  });
  // The next login on this browser chooses its own school.
  response.cookies.delete({ name: SCHOOL_COOKIE, path: "/organisations" });
  return response;
}
