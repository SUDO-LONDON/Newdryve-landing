import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

/** Opens a receipt's photo: the API checks it is theirs and gives a short-lived address. */
export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!path || path.length > 500) return new Response("Receipt not found.", { status: 404 });
  const answer = await orgProxy(request, `/v1/admin/expenses/receipts/view?path=${encodeURIComponent(path)}`, "GET");
  const body = (await answer.json().catch(() => null)) as { url?: string } | null;
  if (!answer.ok || !body?.url) return new Response("This receipt couldn't be opened. Try again.", { status: answer.ok ? 502 : answer.status });
  return new Response(null, { status: 302, headers: { location: body.url, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}
