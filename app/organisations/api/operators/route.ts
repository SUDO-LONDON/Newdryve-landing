import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/organisations/me/operators: the school's operators. */
export async function GET(request: Request) {
  return orgProxy(request, "/v1/organisations/me/operators", "GET");
}

/** POST /v1/organisations/me/operators: add an operator, and get their WhatsApp link. */
export async function POST(request: Request) {
  return orgProxy(request, "/v1/organisations/me/operators", "POST");
}
