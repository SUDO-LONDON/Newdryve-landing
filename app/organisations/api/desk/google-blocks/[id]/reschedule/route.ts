import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** POST /v1/school-desk/google-blocks/:id/reschedule: the office marks an instructor's Google event rescheduled (Newdryve ADR-120). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "That event could not be found." }, { status: 404, headers: { "cache-control": "no-store" } });
  return orgProxy(request, `/v1/school-desk/google-blocks/${id}/reschedule`, "POST");
}
