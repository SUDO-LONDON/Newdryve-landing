import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return Response.json({ error: "That expense wasn't found." }, { status: 404 });
  return orgProxy(request, `/v1/admin/expenses/${id}`, "DELETE");
}
