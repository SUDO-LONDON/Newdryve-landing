import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Behind the landing router (scripts/railway-start-landing.cjs) a route
 * handler's request.url is Next's own address, https://localhost:4301, so a
 * redirect built from it sends the browser to localhost. Signing out must send
 * the browser to the login page on the site it is already on.
 */

const signOut = vi.fn(async () => ({ error: null }));

vi.mock("@/lib/organisations/supabase-server", () => ({
  createOrganisationSupabaseServerClient: async () => ({ auth: { signOut } }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { signOut } }),
}));

const INTERNAL = "https://localhost:4301";

beforeEach(() => signOut.mockClear());

describe("signing out", () => {
  it("sends a school admin to the portal login on the same site, and forgets the school", async () => {
    const { POST } = await import("@/app/organisations/auth/signout/route");
    const response = await (POST as (request?: Request) => Promise<Response>)(
      new Request(`${INTERNAL}/organisations/auth/signout`, { method: "POST" }),
    );
    expect(signOut).toHaveBeenCalledOnce();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/organisations/login");
    expect(response.headers.get("set-cookie")).toMatch(/Path=\/organisations/);
  });

  it("sends the founder to the ops login on the same site", async () => {
    const { POST } = await import("@/app/ops/auth/signout/route");
    const response = await (POST as (request?: Request) => Promise<Response>)(
      new Request(`${INTERNAL}/ops/auth/signout`, { method: "POST" }),
    );
    expect(signOut).toHaveBeenCalledOnce();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/ops/login");
  });
});
