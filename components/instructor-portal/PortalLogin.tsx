"use client";

import { useState, type FormEvent } from "react";
import { Card, Field, Notice, Pill, Wordmark } from "@/components/organisations/ui";
import { createOrganisationSupabaseBrowserClient } from "@/lib/organisations/supabase-client";

export default function PortalLogin({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error: refused } = await createOrganisationSupabaseBrowserClient().auth.signInWithPassword({ email: email.trim(), password });
      if (!refused) return window.location.assign(next);
      setError(refused.code === "invalid_credentials" ? "That email and password don't match." : "Couldn't sign in. Try again in a minute.");
    } catch {
      setError("Couldn't reach Newdryve. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <p className="mb-6 text-center"><Wordmark size={28} /></p>
      <Card as="div" pad="p-6">
        <h1 className="font-heading text-[32px] leading-[36px] tracking-[-0.025em]">Instructor sign in</h1>
        <p className="mt-2 text-[15px] leading-[22px] text-fg2">Use the email and password you use in the Newdryve app.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
          <Pill type="submit" full busy={busy}>{busy ? "Signing in…" : "Sign in"}</Pill>
        </form>
        <p className="mt-5 text-sm leading-5 text-fg2">Forgotten your password? Reset it from the sign-in screen in the app.</p>
      </Card>
    </main>
  );
}
