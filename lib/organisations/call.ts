/**
 * The portal's browser calls to its own route handlers: JSON in and out, and
 * the API's message as the error a form shows. Client-safe.
 */

export async function call<T>(
  url: string,
  init?: { method: "POST" | "DELETE"; body?: unknown; idempotencyKey?: string }
): Promise<T> {
  const headers: Record<string, string> = {};
  if (init?.body !== undefined) headers["content-type"] = "application/json";
  if (init?.idempotencyKey) headers["idempotency-key"] = init.idempotencyKey;
  const res = await fetch(url, init ? {
    method: init.method,
    headers: Object.keys(headers).length ? headers : undefined,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  } : undefined);
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new Error(data?.error || "Something went wrong. Try again.");
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");

/** A fresh retry key for one form send. */
export function retryKey(prefix: string): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${random}`;
}
