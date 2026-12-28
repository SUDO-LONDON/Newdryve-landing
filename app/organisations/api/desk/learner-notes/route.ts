import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** POST /v1/school-desk/learner-notes: the office's note about a learner (Newdryve ADR-136). */
export async function POST(request: Request) {
  return orgProxy(request, "/v1/school-desk/learner-notes", "POST");
}
