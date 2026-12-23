"use client";

import { Notice, Pill } from "@/components/organisations/ui";

export default function PortalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 pt-10 sm:px-6">
      <Notice tone="red" icon="alert" title="This page didn't load">
        <p>Check your connection and try again.</p>
        <Pill small variant="secondary" className="mt-3" onClick={reset}>Try again</Pill>
      </Notice>
    </main>
  );
}
