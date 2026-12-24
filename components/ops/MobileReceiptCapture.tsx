"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RECEIPT_ACCEPT, isAllowedReceipt } from "@/lib/ops/receipts";
import type { CaptureStatus } from "@/lib/ops/types";
import { Card, EmptyCopy, Notice, Pill, TextButton } from "@/components/organisations/ui";

type Phase = "loading" | "invalid" | "expired" | "ready" | "uploading" | "done";

// The phone side of the QR handoff. Opens the rear camera, previews the shot,
// and uploads it against the session token.
export default function MobileReceiptCapture({ token }: { token: string }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initial token check.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/ops/api/capture/${token}`, { cache: "no-store" });
        if (!active) return;
        if (res.status === 404) return setPhase("invalid");
        const d = (await res.json()) as { status?: CaptureStatus };
        if (d.status === "expired") setPhase("expired");
        else if (d.status === "used") setPhase("done");
        else setPhase("ready");
      } catch {
        if (active) setPhase("invalid");
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  // Derive the preview URL from the file; revoke it on change/unmount.
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function choose(f: File | null) {
    setError(null);
    if (f && !isAllowedReceipt(f.name)) {
      setError("That file type isn't supported. Use a photo or PDF.");
      return;
    }
    setFile(f);
  }

  async function upload() {
    if (!file) return;
    setPhase("uploading");
    setError(null);
    const form = new FormData();
    form.set("receipt", file);
    try {
      const res = await fetch(`/ops/api/capture/${token}`, { method: "POST", body: form });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        setPhase("done");
      } else {
        setError(d.error ?? "Upload failed");
        setPhase("ready");
      }
    } catch {
      setError("Could not reach Newdryve. Check your connection and try again.");
      setPhase("ready");
    }
  }

  if (phase === "loading") {
    return (
      <p role="status" className="text-center text-[15px] text-fg2">
        Checking link…
      </p>
    );
  }

  if (phase === "invalid" || phase === "expired") {
    return (
      <Card>
        <EmptyCopy
          icon="alert"
          title={phase === "expired" ? "This link has expired" : "This link is not valid"}
          body="Make a new code from Add spend on your laptop, then scan it."
        />
      </Card>
    );
  }

  if (phase === "done") {
    return (
      <Card>
        <EmptyCopy
          icon="check"
          title="Receipt sent"
          body="Go back to your laptop to finish saving the spend. You can close this tab."
          action={
            <TextButton
              onClick={() => {
                setFile(null);
                setPhase("ready");
              }}
            >
              Take another
            </TextButton>
          }
        />
      </Card>
    );
  }

  // ready / uploading
  return (
    <Card className="space-y-4">
      {preview ? (
        file?.type === "application/pdf" ? (
          <div className="flex min-h-48 items-center justify-center rounded-tile bg-grey p-4 text-[15px] font-semibold [overflow-wrap:anywhere]">{file.name}</div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Receipt preview" className="max-h-64 w-full rounded-tile object-contain" />
        )
      ) : (
        <p className="text-center text-[15px] text-fg2">Take a clear photo of the receipt.</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={RECEIPT_ACCEPT}
        capture="environment"
        onChange={(e) => choose(e.target.files?.[0] ?? null)}
        className="hidden"
      />

      {error && (
        <Notice tone="red" icon="alert">
          {error}
        </Notice>
      )}

      <div className="flex flex-col gap-2">
        <Pill full variant={file ? "secondary" : "primary"} onClick={() => inputRef.current?.click()} disabled={phase === "uploading"}>
          {file ? "Choose another" : "Open camera"}
        </Pill>
        {file ? (
          <Pill full onClick={upload} busy={phase === "uploading"}>
            {phase === "uploading" ? "Sending…" : "Send receipt"}
          </Pill>
        ) : null}
      </div>
    </Card>
  );
}
