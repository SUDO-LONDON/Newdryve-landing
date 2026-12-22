import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** PATCH /v1/school-desk/site/enquiries/:id: mark a website enquiry dealt with, or not. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "Enquiry not found" }, { status: 404 });
  return orgProxy(request, `/v1/school-desk/site/enquiries/${id}`, "PATCH");
}
