import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The ops sign-in page showed a bare "{}" when Supabase answered the sign-in
// link request with a 5xx: Supabase's auth client throws the reply body away.
// These run the real browser client against a stubbed Supabase.

const SUPABASE_URL = "https://ops-test.supabase.co";

function reply(status: number, body: string, contentType = "application/json") {
  return new Response(body, { status, headers: { "content-type": contentType } });
}

async function loadClient() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-test-key");
  const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
  const signInError = await import("@/lib/ops/sign-in-error");
  return { supabase: createSupabaseBrowserClient(), ...signInError };
}

async function requestLink(status: number, body: string, contentType?: string) {
  const fetchStub = vi.fn<typeof fetch>(async () => reply(status, body, contentType));
  vi.stubGlobal("fetch", fetchStub);
  const { supabase, describeSignInError } = await loadClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: "founder@newdryve.com",
    options: { emailRedirectTo: "https://newdryve.com/ops/auth/confirm?next=%2Fops" },
  });
  return { error, describeSignInError, fetchStub };
}

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("ops sign-in errors", () => {
  it("shows Supabase's reason when it cannot send the sign-in email, not {}", async () => {
    const { error, describeSignInError, fetchStub } = await requestLink(
      500,
      JSON.stringify({ code: 500, error_code: "unexpected_failure", msg: "Error sending magic link email" })
    );

    expect(String(fetchStub.mock.calls[0][0])).toContain(`${SUPABASE_URL}/auth/v1/otp`);
    expect(error?.message).toBe("{}");
    expect(describeSignInError(error!)).toBe(
      "Supabase couldn't send the sign-in link (error 500: Error sending magic link email). " +
        "The email sender (SMTP) set up in the ops Supabase project is failing."
    );
  });

  it("names the status when a gateway error page gives no reason", async () => {
    const { error, describeSignInError } = await requestLink(
      503,
      "<html><body>Service Unavailable</body></html>",
      "text/html"
    );

    expect(error?.message).toBe("{}");
    expect(describeSignInError(error!)).toBe(
      "Supabase's sign-in service failed (error 503) and gave no reason. Try again in a minute; if it keeps failing, check the Auth logs of the ops Supabase project."
    );
  });

  it("keeps Supabase's own message for an ordinary refusal", async () => {
    const { error, describeSignInError } = await requestLink(
      422,
      JSON.stringify({ code: 422, error_code: "otp_disabled", msg: "Signups not allowed for otp" })
    );

    expect(describeSignInError(error!)).toBe("Signups not allowed for otp");
  });

  it("explains the email rate limit", async () => {
    const { error, describeSignInError } = await requestLink(
      429,
      JSON.stringify({ code: 429, error_code: "over_email_send_rate_limit", msg: "email rate limit exceeded" })
    );

    expect(describeSignInError(error!)).toMatch(/^Too many sign-in emails were requested/);
  });

  it("does not carry an earlier failure into a later error", async () => {
    const { describeSignInError, takeAuthServerFailure } = await loadClient();
    const { authAwareFetch } = await import("@/lib/ops/sign-in-error");
    vi.stubGlobal("fetch", vi.fn(async () => reply(500, JSON.stringify({ msg: "Error sending magic link email" }))));

    await authAwareFetch(`${SUPABASE_URL}/auth/v1/otp`, { method: "POST" });
    expect(takeAuthServerFailure()).toEqual({ status: 500, message: "Error sending magic link email" });
    expect(describeSignInError({ message: "{}" })).toBe(
      "Sign-in failed and Supabase gave no reason. Try again in a minute."
    );
  });

  it("ignores failures from anything but Supabase auth", async () => {
    const { authAwareFetch, takeAuthServerFailure } = await loadClient();
    vi.stubGlobal("fetch", vi.fn(async () => reply(500, JSON.stringify({ msg: "boom" }))));

    await authAwareFetch(`${SUPABASE_URL}/rest/v1/ops_items`);
    expect(takeAuthServerFailure()).toBeNull();
  });
});
