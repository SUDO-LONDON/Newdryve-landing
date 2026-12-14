import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/calendar?from=&days=: the school's day or week (ADR-109). Only these keys reach the API. */
export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const params = new URLSearchParams();
  const from = search.get("from");
  const days = search.get("days");
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) params.set("from", from);
  if (days && /^[1-7]$/.test(days)) params.set("days", days);
  const query = params.toString();
  return orgProxy(request, `/v1/school-desk/calendar${query ? `?${query}` : ""}`, "GET");
}
