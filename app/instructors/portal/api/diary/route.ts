import { diaryChunks, type Diary } from "@/lib/instructor-portal/diary";
import { orgProxy } from "@/lib/organisations/portal";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const chunks = diaryChunks(from, to);
  if (!chunks.length) return Response.json({ error: "Choose a day, a week or a month." }, { status: 400 });
  const parts = await Promise.all(chunks.map(([a, b]) => orgProxy(request, `/v1/admin/diary?from=${a}&to=${b}`, "GET")));
  const failed = parts.find((part) => !part.ok);
  if (failed) return failed;
  const days = (await Promise.all(parts.map((part) => part.json() as Promise<Diary>))).flatMap((part) => part.days);
  return Response.json({ from, to, days }, { headers: { "cache-control": "no-store" } });
}
