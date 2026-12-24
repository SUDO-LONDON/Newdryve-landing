import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** POST /v1/organisations/me/payments/dashboard-link: a single-use link into the school's own Stripe dashboard. */
export async function POST(request: Request) {
  return orgProxy(request, "/v1/organisations/me/payments/dashboard-link", "POST");
}
