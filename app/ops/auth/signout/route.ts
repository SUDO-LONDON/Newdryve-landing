// Sign the founder out. Posted from the nav. ops_last_active is the cookie of
// the inactivity timeout that no longer exists; browsers that still hold one
// have it cleared here.
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { VERIFIED_COOKIE } from "@/lib/ops/session";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  // A relative Location: behind the landing router request.url is Next's own
  // internal address (https://localhost:4301), not the one the browser used.
  const res = new NextResponse(null, {
    status: 303,
    headers: { location: "/ops/login", "cache-control": "no-store" },
  });
  res.cookies.delete("ops_last_active");
  res.cookies.delete(VERIFIED_COOKIE);
  res.cookies.set("ops_last_active", "", { path: "/", maxAge: 0 });
  res.cookies.set(VERIFIED_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set("ops_last_active", "", { path: "/ops", maxAge: 0 });
  res.cookies.set(VERIFIED_COOKIE, "", { path: "/ops", maxAge: 0 });
  return res;
}
