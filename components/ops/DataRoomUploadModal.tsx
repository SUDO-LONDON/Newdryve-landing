"use client";

import { useState } from "react";
import { DATA_ROOM_CATEGORIES } from "@/lib/ops/types";
import type { DataRoomDocument } from "@/components/ops/DataRoom";
import { Checkbox, Dialog, Field, FileField, Notice, Pill, Select, TextArea } from "@/components/organisations/ui";

const ALLOWED_EXTENSIONS = ["pdf", "docx", "xlsx", "pptx", "csv", "png", "jpg", "jpeg"];

function extensionOf(filename: string): string {
  const i = filename.lastIndexOf(".");
  return i === -1 ? "" : filename.slice(i + 1).toLowerCase();
}

// Upload dialog, shared by two flows:
//  - mode "new": upload a brand-new document (or a new version, if the
//    name+category combination already exists — the API decides that).
//  - mode "replace": upload a new version of an existing document; category
//    and name are fixed to the target document.
export default function DataRoomUploadModal({
  mode,
  lockedCategory,
  existingDoc,
  onClose,
  onDone,
}: {
  mode: "new" | "replace";
  lockedCategory?: string;
  existingDoc?: DataRoomDocument;
  onClose: () => void;
  onDone: (doc: DataRoomDocument) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState(lockedCategory ?? DATA_ROOM_CATEGORIES[0]?.id ?? "");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [confidential, setConfidential] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function handleFile(f: File | null) {
    setFile(f);
    if (f && mode === "new" && !name) setName(f.name);
  }

  async function submit() {
    if (!file) {
      setError("Choose a file to upload");
      return;
    }
    const ext = extensionOf(file.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setError(`Unsupported file type .${ext || "?"}. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`);
      return;
    }
    if (mode === "new" && !category) {
      setError("Choose a category");
      return;
    }

    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("file", file);

    let res: Response;
    if (mode === "replace" && existingDoc) {
      res = await fetch(`/ops/api/documents/${existingDoc.id}`, { method: "PATCH", body: form });
    } else {
      form.set("category", category);
      if (name.trim()) form.set("name", name.trim());
      if (description.trim()) form.set("description", description.trim());
      form.set("confidential", confidential ? "true" : "false");
      res = await fetch("/ops/api/documents", { method: "POST", body: form });
    }

    const d = await res.json();
    setBusy(false);
    if (d.document) onDone(d.document);
    else setError(d.error ?? "Upload failed");
  }

  const title = mode === "replace" ? `Replace ${existingDoc?.name ?? "document"}` : "Upload document";

  return (
    <Dialog label={title} onClose={() => (busy ? undefined : onClose())}>
      <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">{title}</h2>

      <div className="mt-5 space-y-5">
        <FileField
          label="File"
          accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",")}
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          help={`Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`}
        />

        {mode === "new" && (
          <>
            <Select label="Category" value={category} disabled={!!lockedCategory} onChange={(e) => setCategory(e.target.value)}>
              {DATA_ROOM_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Field
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Defaults to the file name"
              help="The same name in this category adds a new version, not a new document."
            />
            <TextArea label="Description" optional value={description} onChange={(e) => setDescription(e.target.value)} />
            <Checkbox label="Confidential" checked={confidential} onChange={(e) => setConfidential(e.target.checked)} />
          </>
        )}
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
          {busy ? "Uploading…" : mode === "replace" ? "Upload version" : "Upload"}
        </Pill>
      </div>
    </Dialog>
  );
}
