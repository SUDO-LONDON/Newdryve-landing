"use client";

import { useState } from "react";
import { Notice, Pill, TextArea } from "@/components/organisations/ui";
import { apiError, readJson } from "@/lib/organisations/http";

/** The shortest reason the server takes. */
export const MIN_REASON = 3;
export const MAX_REASON = 200;

const ERROR_TEXT: Record<string, string> = {
  lesson_not_cancellable: "This lesson has already finished or been cancelled.",
  lesson_started: "This lesson has already started, so it can no longer be cancelled.",
  school_cancel_not_ready: "Cancelling from the portal is not switched on yet. Try again shortly.",
  cancel_after_start: "This lesson's start time has passed. Its instructor records what happened instead.",
};

/**
 * The school cancels a lesson or declines a request, and says why. The reason
 * is required: the learner (and the instructor, for a lesson) is sent it.
 * `send` posts it and returns the response; the form shows what came back.
 */
export default function CancelLessonForm({
  openLabel,
  confirmLabel,
  busyLabel,
  help,
  notFoundText,
  disabled,
  send,
  onDone,
}: {
  openLabel: string;
  confirmLabel: string;
  busyLabel: string;
  help: string;
  /** What a 404 means here: the lesson is not one the school can cancel. */
  notFoundText?: string;
  disabled?: boolean;
  send: (reason: string) => Promise<Response>;
  /** Called with what the server answered. */
  onDone: (body: unknown) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = reason.trim();

  async function submit() {
    if (busy || trimmed.length < MIN_REASON) return;
    setBusy(true);
    setError(null);
    try {
      const response = await send(trimmed);
      const body = await readJson(response);
      if (!response.ok) {
        const info = apiError(body, response.status, "Could not cancel that.");
        setError((info.code && ERROR_TEXT[info.code]) || (response.status === 404 && notFoundText) || info.message);
        return;
      }
      setOpen(false);
      setReason("");
      onDone(body);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Pill variant="danger" small full onClick={() => setOpen(true)} disabled={disabled}>
        {openLabel}
      </Pill>
    );
  }
  return (
    <div className="space-y-3">
      <TextArea
        label="Reason"
        help={help}
        value={reason}
        maxLength={MAX_REASON}
        onChange={(event) => setReason(event.target.value)}
        disabled={busy}
      />
      {error ? (
        <Notice tone="red" icon="alert" role="alert">
          <p>{error}</p>
        </Notice>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Pill variant="danger" small busy={busy} onClick={submit} disabled={busy || trimmed.length < MIN_REASON}>
          {busy ? busyLabel : confirmLabel}
        </Pill>
        <Pill variant="outline" small onClick={() => { setOpen(false); setError(null); }} disabled={busy}>
          Keep it
        </Pill>
      </div>
    </div>
  );
}
