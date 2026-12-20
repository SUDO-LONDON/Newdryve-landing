import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/site: the school's website content, for its admin (an operator gets 403 `admin_only`). */
export async function GET(request: Request) {
  return orgProxy(request, "/v1/school-desk/site", "GET");
}

/** PUT /v1/school-desk/site: save the content; `updated_at` is the one last read (409 `site_changed` if it moved on). */
export async function PUT(request: Request) {
  return orgProxy(request, "/v1/school-desk/site", "PUT");
}
