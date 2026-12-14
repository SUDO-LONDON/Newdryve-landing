// Turns a failed sign-in link request into words a founder can act on.
//
// Supabase's auth client reports any 5xx reply (500-504, 520-530) as an error
// whose message is the literal text "{}": it stringifies the Response object
// instead of reading the body. That hides Supabase's own reason, most often
// "Error sending magic link email" when the project's email sender fails. So
// the browser client's fetch keeps the reason of the last failed auth reply,
// and describeSignInError puts it back.

export type AuthServerFailure = { status: number; message: string | null };

const RATE_LIMITED =
  "Too many sign-in emails were requested. Wait a minute and try again; if this keeps happening, configure Supabase custom SMTP.";

let lastFailure: AuthServerFailure | null = null;

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function reasonFrom(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const fields = body as Record<string, unknown>;
  for (const key of ["msg", "message", "error_description", "error"]) {
    const value = fields[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

/** fetch for the browser Supabase client: remembers why an auth call failed. */
export async function authAwareFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status >= 500 && requestUrl(input).includes("/auth/v1/")) {
    let message: string | null = null;
    try {
      message = reasonFrom(await res.clone().json());
    } catch {
      // A gateway error page is HTML and carries no reason.
    }
    lastFailure = { status: res.status, message };
  }
  return res;
}

/** The last failed auth reply, cleared once read. */
export function takeAuthServerFailure(): AuthServerFailure | null {
  const failure = lastFailure;
  lastFailure = null;
  return failure;
}

export function describeSignInError(
  error: { message?: string; status?: number },
  failure: AuthServerFailure | null = takeAuthServerFailure()
): string {
  const message = (error.message ?? "").trim();
  if (message.toLowerCase().includes("rate limit")) return RATE_LIMITED;

  const status = failure?.status ?? error.status ?? 0;
  if (status >= 500) {
    const reason = failure?.message;
    if (!reason) {
      return `Supabase's sign-in service failed (error ${status}) and gave no reason. Try again in a minute; if it keeps failing, check the Auth logs of the ops Supabase project.`;
    }
    const emailHint = /email|smtp|mail/i.test(reason)
      ? " The email sender (SMTP) set up in the ops Supabase project is failing."
      : "";
    return `Supabase couldn't send the sign-in link (error ${status}: ${reason}).${emailHint}`;
  }

  if (!message || message === "{}") {
    return "Sign-in failed and Supabase gave no reason. Try again in a minute.";
  }
  return message;
}
