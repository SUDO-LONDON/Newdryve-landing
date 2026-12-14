import { orgProxy } from "@/lib/organisations/portal";
import { ukMobile } from "@/lib/organisations/desk";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/packages: what the school sells, and the hours a caller has (by their mobile). */
export async function GET(request: Request) {
  const phone = ukMobile(new URL(request.url).searchParams.get("phone") ?? "");
  return orgProxy(request, `/v1/school-desk/packages${phone ? `?phone=${encodeURIComponent(phone)}` : ""}`, "GET");
}
