import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/holds?status=held&scope=school: every time held at the school (ADR-109, for operators too). */
export async function GET(request: Request) {
  return orgProxy(request, "/v1/school-desk/holds?status=held&scope=school", "GET");
}

/** POST /v1/school-desk/holds: hold a time for a caller and text them a link to confirm. */
export async function POST(request: Request) {
  return orgProxy(request, "/v1/school-desk/holds", "POST");
}
