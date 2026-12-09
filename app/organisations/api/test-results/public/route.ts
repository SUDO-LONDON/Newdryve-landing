import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** PUT /v1/organisations/me/test-results/public { show_pass_rate, organisation_id? } (Newdryve #781 §3, #902). */
export async function PUT(request: Request) {
  return orgProxy(request, "/v1/organisations/me/test-results/public", "PUT");
}
