"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CaptureStatus, OpsExpense } from "@/lib/ops/types";
import { RECEIPT_ACCEPT, isAllowedReceipt } from "@/lib/ops/receipts";
import { Card, Dialog, Field, FileField, Icon, Notice, Pill, Segmented, TextButton } from "@/components/organisations/ui";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

type Source = "upload" | "phone";

// Add-spend dialog. A receipt is mandatory and can arrive two ways: a direct
// file upload, or a QR handoff where the receipt is photographed on a phone and
// this dialog polls until it lands.
export default function SpendModal({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (expense: OpsExpense) => void;
}) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [spentOn, setSpentOn] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [source, setSource] = useState<Source>("upload");
  const [file, setFile] = useState<File | null>(null);

  // Phone-capture handoff state.
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [captureToken, setCaptureToken] = useState<string | null>(null);
  const [captureStatus, setCaptureStatus] = useState<CaptureStatus | null>(null);
  const [generating, setGenerating] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => stopPolling, [stopPolling]);

  async function generateQr() {
    setGenerating(true);
    setError(null);
    stopPolling();
    try {
      const res = await fetch("/ops/api/capture", { method: "POST" });
      const d = await res.json();
      if (!res.ok || !d.token) {
        setError(d.error ?? "Could not generate a QR code");
        return;
      }
      setCaptureToken(d.token);
      setQrSvg(d.qrSvg);
      setCaptureStatus("pending");
      pollRef.current = setInterval(async () => {
        const r = await fetch(`/ops/api/capture/${d.token}`, { cache: "no-store" });
        if (!r.ok) return;
        const s = (await r.json()) as { status?: CaptureStatus };
        if (s.status) setCaptureStatus(s.status);
        if (s.status === "received" || s.status === "expired") stopPolling();
      }, 2500);
    } finally {
      setGenerating(false);
    }
  }

  async function submit() {
    const amountNum = Number(amount);
    if (!description.trim()) return setError("Enter what the spend was for");
    if (!Number.isFinite(amountNum) || amountNum <= 0) return setError("Enter an amount greater than 0");

    if (source === "upload") {
      if (!file) return setError("Choose a receipt file, or switch to phone capture");
      if (!isAllowedReceipt(file.name)) return setError("Unsupported receipt type. Use a photo or PDF.");
    } else if (captureStatus !== "received" || !captureToken) {
      return setError("Scan the QR code and send the receipt from your phone first");
    }

    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("description", description.trim());
    form.set("amount", String(amountNum));
    if (category.trim()) form.set("category", category.trim());
    form.set("spent_on", spentOn);
    if (source === "upload" && file) form.set("receipt", file);
    if (source === "phone" && captureToken) form.set("capture_token", captureToken);

    const res = await fetch("/ops/api/expenses", { method: "POST", body: form });
    const d = await res.json();
    setBusy(false);
    if (d.expense) onDone(d.expense as OpsExpense);
    else setError(d.error ?? "Failed to record spend");
  }

  return (
    <Dialog label="Add spend" onClose={() => (busy ? undefined : onClose())}>
      <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">Add spend</h2>

      <div className="mt-5 space-y-5">
        <Field label="What was it for?" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Domain renewal" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field
            label="Amount (£)"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
          <Field label="Date" type="date" value={spentOn} max={todayISO()} onChange={(e) => setSpentOn(e.target.value)} />
        </div>
        <Field label="Category" optional value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Software, marketing, legal" />

        <div className="space-y-3">
          <Segmented
            label="How to add the receipt"
            value={source}
            onChange={setSource}
            options={[
              { value: "upload", label: "Upload receipt" },
              { value: "phone", label: "Use my phone" },
            ]}
          />
          {source === "upload" ? (
            <FileField label="Receipt" accept={RECEIPT_ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} help="A photo or PDF. Every spend needs one." />
          ) : (
            <Card as="div" tone="grey" radius="tile" className="text-center">
              {captureStatus === "received" ? (
                <div role="status">
                  <Icon name="check" size={28} className="mx-auto" />
                  <p className="mt-2 text-[15px] font-semibold">Receipt received from your phone</p>
                  <TextButton onClick={generateQr}>Scan a different one</TextButton>
                </div>
              ) : qrSvg && captureStatus !== "expired" ? (
                <div>
                  <div className="mx-auto size-[180px] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
                  <p className="mt-3 text-[15px] font-semibold">Scan with your phone camera</p>
                  <p className="mt-1 text-sm text-fg2">Waiting for the photo. Keep this open.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[15px] text-fg2">{captureStatus === "expired" ? "That code expired." : "Scan a code, then photograph the receipt."}</p>
                  <Pill small variant="outline" onClick={generateQr} busy={generating}>
                    {generating ? "Making a code…" : captureStatus === "expired" ? "Make a new code" : "Make a code"}
                  </Pill>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      {error && (
        <Notice tone="red" icon="alert" className="mt-5">
          {error}
        </Notice>
      )}

      <div className="mt-6 flex justify-end gap-2">
        <Pill variant="secondary" onClick={onClose} disabled={busy}>
          Cancel
        </Pill>
        <Pill onClick={submit} busy={busy}>
          {busy ? "Saving…" : "Save spend"}
        </Pill>
      </div>
    </Dialog>
  );
}
