import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** POST /v1/organisations/me/payments/onboard: a fresh Stripe setup link for the school. */
export async function POST(request: Request) {
  return orgProxy(request, "/v1/organisations/me/payments/onboard", "POST");
}
