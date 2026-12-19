import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SCHOOL = "11111111-2222-4333-8444-555555555555";
let chosen: string | null = null;
let token: string | null = "token";

vi.mock("@/lib/organisations/supabase-server", () => ({ getOrganisationAccessToken: async () => token }));
vi.mock("@/lib/organisations/role-server", () => ({ getPortalRole: async () => "admin" }));
vi.mock("@/lib/organisations/school", () => ({ getChosenSchool: async () => chosen }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

async function load() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_PRODUCT_SUPABASE_URL", "https://supabase.test");
  vi.stubEnv("NEXT_PUBLIC_PRODUCT_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("NEWDRYVE_API_ORIGIN", "https://api.test");
  return import("@/app/organisations/api/desk/site/route");
}

let requests: Array<{ url: string; init: RequestInit }> = [];
function respondWith(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      requests.push({ url, init });
      return new Response(JSON.stringify(body), { status });
    })
  );
}

const SITE = { key: "chilled-driving", url: "https://example.test", content: { version: 1, priceLists: [], events: [], areas: [] }, updated_at: "2026-12-19T14:30:00.000Z", updated_by: null };
const put = (body: unknown, origin = "https://newdryve.com") =>
  new Request("https://newdryve.com/organisations/api/desk/site", {
    method: "PUT",
    headers: { origin, host: "newdryve.com", "content-type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  requests = [];
  chosen = null;
  token = "token";
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("the website proxy route", () => {
  it("reads the site as the signed-in admin", async () => {
    const { GET } = await load();
    respondWith(200, { site: SITE });
    const response = await GET(new Request("https://newdryve.com/organisations/api/desk/site"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ site: SITE });
    expect(requests[0]!.url).toBe("https://api.test/v1/school-desk/site");
    expect(requests[0]!.init.method).toBe("GET");
    expect((requests[0]!.init.headers as Record<string, string>).authorization).toBe("Bearer token");
  });

  it("scopes the read to the school chosen in the picker", async () => {
    chosen = SCHOOL;
    const { GET } = await load();
    respondWith(200, { site: null });
    await GET(new Request("https://newdryve.com/organisations/api/desk/site"));
    expect(requests[0]!.url).toBe(`https://api.test/v1/school-desk/site?organisation_id=${SCHOOL}`);
  });

  it("forwards a save with its content and the updated_at last read", async () => {
    const { PUT } = await load();
    respondWith(200, { site: SITE });
    const response = await PUT(put({ content: SITE.content, updated_at: SITE.updated_at }));
    expect(response.status).toBe(200);
    expect(requests[0]!.url).toBe("https://api.test/v1/school-desk/site");
    expect(requests[0]!.init.method).toBe("PUT");
    expect(JSON.parse(String(requests[0]!.init.body))).toEqual({ content: SITE.content, updated_at: SITE.updated_at });
  });

  it("names the chosen school on a save, in the body and the query", async () => {
    chosen = SCHOOL;
    const { PUT } = await load();
    respondWith(200, { site: SITE });
    await PUT(put({ content: SITE.content, updated_at: SITE.updated_at }));
    expect(requests[0]!.url).toBe(`https://api.test/v1/school-desk/site?organisation_id=${SCHOOL}`);
    expect(JSON.parse(String(requests[0]!.init.body))).toEqual({ content: SITE.content, updated_at: SITE.updated_at, organisation_id: SCHOOL });
  });

  it("passes the API's refusals through with their message and code", async () => {
    const { PUT, GET } = await load();
    respondWith(409, { error: { code: "site_changed", message: "The website was changed by someone else." } });
    const conflict = await PUT(put({ content: SITE.content, updated_at: "2026-12-01T00:00:00.000Z" }));
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({ error: "The website was changed by someone else.", code: "site_changed" });

    respondWith(403, { error: { code: "admin_only", message: "Only a school admin can change the website." } });
    const operator = await GET(new Request("https://newdryve.com/organisations/api/desk/site"));
    expect(operator.status).toBe(403);
    expect(await operator.json()).toMatchObject({ code: "admin_only" });
  });

  it("refuses a save from another site, and one with no session, without calling the API", async () => {
    const { PUT } = await load();
    respondWith(200, { site: SITE });
    expect((await PUT(put({ content: SITE.content, updated_at: SITE.updated_at }, "https://evil.example"))).status).toBe(403);
    token = null;
    expect((await PUT(put({ content: SITE.content, updated_at: SITE.updated_at }))).status).toBe(401);
    expect(requests).toEqual([]);
  });
});
