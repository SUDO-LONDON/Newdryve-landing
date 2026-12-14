import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** DELETE /v1/school-desk/holds/:id: let a held time go. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "That hold could not be found." }, { status: 404, headers: { "cache-control": "no-store" } });
  return orgProxy(request, `/v1/school-desk/holds/${id}`, "DELETE");
}
