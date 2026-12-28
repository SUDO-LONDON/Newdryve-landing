import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** DELETE /v1/school-desk/learner-notes/:id: take a note back. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "That note could not be found." }, { status: 404, headers: { "cache-control": "no-store" } });
  return orgProxy(request, `/v1/school-desk/learner-notes/${id}`, "DELETE");
}
