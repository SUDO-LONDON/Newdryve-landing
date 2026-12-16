import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/google-blocks/:id/free-times?date=&after=&limit=: the instructor's free times for a rescheduled Google event (Newdryve ADR-120). Only these keys reach the API. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "That event could not be found." }, { status: 404, headers: { "cache-control": "no-store" } });
  const search = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  const date = search.get("date");
  const after = search.get("after");
  const limit = search.get("limit");
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) query.set("date", date);
  if (after && !Number.isNaN(Date.parse(after))) query.set("after", new Date(after).toISOString());
  if (limit && /^[1-6]$/.test(limit)) query.set("limit", limit);
  const qs = query.toString();
  return orgProxy(request, `/v1/school-desk/google-blocks/${id}/free-times${qs ? `?${qs}` : ""}`, "GET");
}
