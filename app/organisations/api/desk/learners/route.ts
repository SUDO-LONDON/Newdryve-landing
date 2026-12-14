import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/learners?q=: the school's learners, or those matching a name or mobile (ADR-109). */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  return orgProxy(request, `/v1/school-desk/learners${q.length >= 2 ? `?q=${encodeURIComponent(q)}` : ""}`, "GET");
}

/** POST /v1/school-desk/learners: add a caller to the school's list. */
export async function POST(request: Request) {
  return orgProxy(request, "/v1/school-desk/learners", "POST");
}
