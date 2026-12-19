import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/organisations/me/payments: where the school's own Stripe setup is. */
export async function GET(request: Request) {
  const org = uuidOrNull(new URL(request.url).searchParams.get("organisation_id"));
  return orgProxy(request, `/v1/organisations/me/payments${org ? `?organisation_id=${org}` : ""}`, "GET");
}
