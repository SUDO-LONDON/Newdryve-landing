"use client";

import { useState } from "react";
import type { Founder, OpsBoard, OpsField } from "@/lib/ops/types";
import FieldInput from "@/components/ops/FieldInput";
import { Dialog, Notice, Pill } from "@/components/organisations/ui";

// The "New item" dialog for a board. Create runs once: the button is disabled
// from the first press until the server has answered, so a second press (or
// a slow network) cannot make the same item twice.
export default function NewItemModal({
  board,
  fields,
  founders,
  onCancel,
  onCreate,
}: {
  board: OpsBoard;
  fields: OpsField[];
  founders: Founder[];
  onCancel: () => void;
  /** Resolves when the server has answered, whether or not it created the item. */
  onCreate: (values: Record<string, unknown>) => Promise<unknown> | void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = {};
    for (const f of fields) {
      if (f.key === "stage") init[f.key] = board.stages[0] ?? "";
      else if (f.type === "boolean") init[f.key] = false;
      else init[f.key] = "";
    }
    return init;
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    for (const f of fields) {
      if (f.required && !values[f.key]) {
        setError(`${f.label} is required`);
        return;
      }
    }
    setError(null);
    setBusy(true);
    try {
      await onCreate(values);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog label={`New item, ${board.name}`} onClose={() => (busy ? undefined : onCancel())}>
      <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">New in {board.name}</h2>
      <div className="mt-5 space-y-5">
        {fields.map((f) => (
          <FieldInput
            key={f.key}
            field={f}
            board={board}
            founders={founders}
            value={values[f.key]}
            onChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))}
            help={f.required ? "Required" : undefined}
          />
        ))}
      </div>
      {error && (
        <Notice tone="red" icon="alert" className="mt-5">
          {error}
        </Notice>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Pill variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Pill>
        <Pill onClick={submit} busy={busy}>
          {busy ? "Creating…" : "Create"}
        </Pill>
      </div>
    </Dialog>
  );
}
