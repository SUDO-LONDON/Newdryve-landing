"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiError, readJson } from "@/lib/organisations/http";
import { Pill } from "@/components/organisations/ui";

/**
 * "Remove from organisation" for one instructor, behind a confirm. Used by the
 * school portal and by ops, each with its own endpoint. The API ends the
 * membership (the API stops billing them; the week they leave is not invoiced)
 * and notifies the school's admins; the page then re-reads the roster.
 */
export default function RemoveMemberButton({
  endpoint,
  instructorName,
  organisationName,
  className,
  errorClassName,
}: {
  endpoint: string;
  instructorName: string;
  organisationName: string;
  className?: string;
  /** Ops only: its own look for the error line. */
  errorClassName?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    const ok = window.confirm(
      `Remove ${instructorName} from ${organisationName}?\n\n` +
        "They leave the organisation and its listing, and the organisation stops charging them a fee. " +
        "The organisation's admins are notified. They cannot use the join code again until they are invited back: email hello@newdryve.com to arrange it."
    );
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(endpoint, { method: "DELETE" });
      if (!response.ok) {
        const info = apiError(await readJson(response), response.status, "Could not remove that instructor.");
        throw new Error(
          response.status === 404 ? `${instructorName} is no longer a member. Refresh to see the current list.` : info.message
        );
      }
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove that instructor.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      {className ? (
        // Ops draws it in its own look.
        <button
          type="button"
          onClick={() => void remove()}
          disabled={busy}
          aria-label={`Remove ${instructorName} from ${organisationName}`}
          className={className}
        >
          {busy ? "Removing…" : "Remove from organisation"}
        </button>
      ) : (
        <Pill variant="danger" small onClick={() => void remove()} disabled={busy} aria-label={`Remove ${instructorName} from ${organisationName}`}>
          {busy ? "Removing…" : "Remove from school"}
        </Pill>
      )}
      {error ? (
        <span role="alert" className={className ? errorClassName : "max-w-56 text-right text-[13px] text-red-ink"}>
          {error}
        </span>
      ) : null}
    </span>
  );
}
