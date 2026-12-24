"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, Field, Notice, Pill, Wordmark } from "@/components/organisations/ui";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
const RESEND_COOLDOWN_SECONDS = 60;

function opsAuthCallbackOrigin(): string {
  if (PUBLIC_SITE_URL) return PUBLIC_SITE_URL;

  const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
  if (localHosts.has(window.location.hostname)) {
    return window.location.origin;
  }

  return "https://newdryve.com";
}

function LoginInner() {
  const params = useSearchParams();
  const next = sanitizeNext(params.get("next"));
  const linkError = params.get("error") === "1";

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cooldownRemaining = lastSentAt
    ? Math.max(
        0,
        RESEND_COOLDOWN_SECONDS - Math.floor((now - lastSentAt) / 1000)
      )
    : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (cooldownRemaining > 0) {
      setStatus("error");
      setMessage(`Please wait ${cooldownRemaining}s before requesting another link.`);
      return;
    }

    setStatus("sending");
    setMessage(null);
    setLastSentAt(Date.now());
    const supabase = createSupabaseBrowserClient();
    const emailRedirectTo = `${opsAuthCallbackOrigin()}/ops/auth/confirm?next=${encodeURIComponent(next)}`;
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo },
    });
    if (error) {
      setStatus("error");
      setMessage(
        error.message.toLowerCase().includes("rate limit")
          ? "Too many sign-in emails were requested. Wait a minute and try again; if this keeps happening, configure Supabase custom SMTP."
          : error.message
      );
    } else {
      setStatus("sent");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div><Wordmark size={28} /></div>
        <Card as="div" pad="p-6 sm:p-8" className="space-y-5">
          <div>
            <h1 className="font-heading text-[32px] leading-[36px] tracking-[-0.025em]">Ops</h1>
            <p className="mt-2 text-[15px] leading-[22px] text-fg2">Founders only. We&apos;ll email you a one-time sign-in link.</p>
          </div>

          {linkError && status !== "sent" && (
            <Notice tone="amber" icon="alert">
              That sign-in link was invalid or expired. Ask for a new one below.
            </Notice>
          )}

          {status === "sent" ? (
            <Notice title="Check your inbox" role="status">
              We sent a sign-in link to {email}. It works only if that address is on the founder list.
            </Notice>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              <Field
                label="Email"
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@newdryve.com"
                error={status === "error" ? message : null}
              />
              <Pill type="submit" full busy={status === "sending"} disabled={cooldownRemaining > 0}>
                {status === "sending" ? "Sending…" : cooldownRemaining > 0 ? `Try again in ${cooldownRemaining}s` : "Send sign-in link"}
              </Pill>
            </form>
          )}
        </Card>
        <p className="text-sm text-fg3">A private internal system. Unauthorised access is prohibited.</p>
      </div>
    </main>
  );
}

function sanitizeNext(next: string | null): string {
  if (!next) return "/ops";
  if (
    next === "/ops/login" ||
    next === "/ops/denied" ||
    next.startsWith("/ops/auth")
  ) {
    return "/ops";
  }
  return next.startsWith("/ops") ? next : "/ops";
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
