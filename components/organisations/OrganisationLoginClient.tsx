"use client";

import { useMemo, useState } from "react";
import { createOrganisationSupabaseBrowserClient } from "@/lib/organisations/supabase-client";
import { Card, Field, Notice, Pill, Wordmark } from "@/components/organisations/ui";

export default function OrganisationLoginClient({ next }: { next: string }) {
  const supabase = useMemo(() => createOrganisationSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message || "Could not sign in.");
      setBusy(false);
      return;
    }

    window.location.assign(next);
  }

  return (
    <main className="min-h-screen bg-paper px-5 py-10 text-fg1">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md flex-col justify-center">
        <p className="mb-6 text-center">
          <Wordmark size={28} />
        </p>
        <Card as="div" pad="p-6">
          <h1 className="font-heading text-[32px] leading-[36px] tracking-[-0.025em]">Sign in</h1>
          <p className="mt-2 text-[15px] leading-[22px] text-fg2">
            Use the email and password for your school&apos;s admin or operator login.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Field
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            {error ? (
              <Notice tone="red" icon="alert">
                {error}
              </Notice>
            ) : null}

            <Pill type="submit" full busy={busy} disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Pill>
          </form>

          <p className="mt-5 text-sm leading-5 text-fg3">This portal is for a school&apos;s own admins and operators only.</p>
        </Card>
      </div>
    </main>
  );
}
