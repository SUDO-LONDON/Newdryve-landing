import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Newdryve #927: Fastify rejects a request that declares a JSON body and
// sends none, so the ops instructor calls with no body (Resend activation,
// Reinstate) must not send content-type: application/json.
async function load() {
  vi.resetModules();
  vi.stubEnv("NEWDRYVE_API_ORIGIN", "https://api.test");
  vi.stubEnv("NEWDRYVE_API_OPS_SECRET", "secret");
  return import("@/lib/ops/instructors");
}

let requests: Array<{ url: string; init: RequestInit }> = [];

/** A stand-in for Fastify 5's JSON parser: a declared JSON body that is empty is a 400. */
function fastifyLike() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      requests.push({ url, init });
      const headers = init.headers as Record<string, string>;
      const declaresJson = Object.keys(headers).some(
        (k) => k.toLowerCase() === "content-type" && headers[k].startsWith("application/json")
      );
      if (declaresJson && (init.body === undefined || init.body === "")) {
        return new Response(
          JSON.stringify({ error: { message: "Body cannot be empty when content-type is set to 'application/json'" } }),
          { status: 400 }
        );
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    })
  );
}

const headersOf = (i: number) => requests[i]!.init.headers as Record<string, string>;

beforeEach(() => {
  requests = [];
  fastifyLike();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("ops instructor calls with no body", () => {
  it("Resend activation sends no JSON content type and succeeds", async () => {
    const { resendInstructorActivation } = await load();
    await expect(resendInstructorActivation("ops@example.com", "app-1")).resolves.toBeUndefined();
    expect(requests[0]!.url).toBe("https://api.test/v1/ops/instructor-applications/app-1/resend-activation");
    expect(requests[0]!.init.method).toBe("POST");
    expect(requests[0]!.init.body).toBeUndefined();
    expect(headersOf(0)["Content-Type"]).toBeUndefined();
    expect(headersOf(0)["x-ops-secret"]).toBe("secret");
    expect(headersOf(0)["x-ops-founder-email"]).toBe("ops@example.com");
  });

  it("Reinstate sends no JSON content type and succeeds", async () => {
    const { reinstateInstructor } = await load();
    await expect(reinstateInstructor("ops@example.com", "app-2")).resolves.toBeUndefined();
    expect(requests[0]!.url).toBe("https://api.test/v1/ops/instructor-applications/app-2/reinstate");
    expect(headersOf(0)["Content-Type"]).toBeUndefined();
  });

  it("a call with a body still declares JSON", async () => {
    const { rejectInstructor } = await load();
    await rejectInstructor("ops@example.com", "app-3", "Not an ADI");
    expect(headersOf(0)["Content-Type"]).toBe("application/json");
    expect(JSON.parse(String(requests[0]!.init.body))).toEqual({ reason: "Not an ADI" });
  });
});
