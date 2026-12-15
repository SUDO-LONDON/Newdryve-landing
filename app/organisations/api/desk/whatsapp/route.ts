import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** GET /v1/school-desk/whatsapp: whether the signed-in operator's WhatsApp is linked, and to which number (masked). */
export async function GET(request: Request) {
  return orgProxy(request, "/v1/school-desk/whatsapp", "GET");
}
