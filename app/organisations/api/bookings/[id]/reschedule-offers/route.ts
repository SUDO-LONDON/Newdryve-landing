import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** POST /v1/organisations/me/bookings/:id/reschedule-offers: the school asks a learner to move a lesson to another time. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "That lesson could not be found." }, { status: 404, headers: { "cache-control": "no-store" } });
  return orgProxy(request, `/v1/organisations/me/bookings/${id}/reschedule-offers`, "POST");
}
