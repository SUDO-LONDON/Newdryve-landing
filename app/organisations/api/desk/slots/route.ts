import { orgProxy } from "@/lib/organisations/portal";
import { safeSlotsQuery } from "@/lib/organisations/desk";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/slots: the earliest times one of the school's instructors is free. */
export async function GET(request: Request) {
  const query = safeSlotsQuery(new URL(request.url).searchParams);
  return orgProxy(request, `/v1/school-desk/slots${query ? `?${query}` : ""}`, "GET");
}
