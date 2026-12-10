import { NextResponse } from "next/server";
import { orgProxy, uuidOrNull } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** POST /v1/organisations/me/lessons-to-reassign/:id/assign (ADR-091): give a leaver's lesson to another member. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  if (!id) return NextResponse.json({ error: "That lesson could not be found." }, { status: 404 });
  return orgProxy(request, `/v1/organisations/me/lessons-to-reassign/${id}/assign`, "POST");
}
