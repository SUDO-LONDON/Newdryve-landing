import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/learner-packages?q=: the hours the school has sold, read only (ADR-109). */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  return orgProxy(request, `/v1/school-desk/learner-packages${q.length >= 2 ? `?q=${encodeURIComponent(q)}` : ""}`, "GET");
}

/** POST /v1/school-desk/learner-packages: sell a package with no lesson held. */
export async function POST(request: Request) {
  return orgProxy(request, "/v1/school-desk/learner-packages", "POST");
}
