import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** POST /v1/organisations/me/bookings/:id/cancel: the school cancels one of its own lessons, with a reason. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "That lesson could not be found." }, { status: 404, headers: { "cache-control": "no-store" } });
  return orgProxy(request, `/v1/organisations/me/bookings/${id}/cancel`, "POST");
}
