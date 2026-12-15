import QRCode from "qrcode";
import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/**
 * POST /v1/school-desk/whatsapp/link-code: a fresh link that binds the
 * operator's own WhatsApp number to their login. The answer also carries the
 * link as a QR picture, drawn here so the phone can scan it off the screen
 * (and the QR library never ships to the browser).
 */
export async function POST(request: Request) {
  const res = await orgProxy(request, "/v1/school-desk/whatsapp/link-code", "POST");
  if (!res.ok) return res;
  const data = (await res.json().catch(() => null)) as { whatsapp_link?: { wa_url?: string } | null } | null;
  const url = data?.whatsapp_link?.wa_url;
  let qr: string | null = null;
  if (url && url.startsWith("https://")) {
    try {
      qr = await QRCode.toDataURL(url, { margin: 1, width: 440 });
    } catch {
      qr = null;
    }
  }
  return new Response(JSON.stringify({ ...data, qr }), {
    status: res.status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
