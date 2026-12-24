"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { DATA_ROOM_CATEGORIES } from "@/lib/ops/types";
import DataRoomUploadModal from "@/components/ops/DataRoomUploadModal";
import { Card, Checkbox, Dialog, EmptyCopy, Field, Notice, Pill, StatusPill, Table, Td, TextArea, TextButton, useConfirm } from "@/components/organisations/ui";

export interface DataRoomVersion {
  id: string;
  document_id?: string;
  storage_path?: string;
  version_label: string | null;
  size: number | null;
  mime: string | null;
  uploaded_by: string | null;
  uploaded_at: string;
}

export interface DataRoomDocument {
  id: string;
  category: string;
  name: string;
  description: string | null;
  confidential: boolean;
  current_version_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  current_version: DataRoomVersion | null;
}

function categoryName(id: string): string {
  return DATA_ROOM_CATEGORIES.find((c) => c.id === id)?.name ?? id;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return "–";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let n = bytes / 1024;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(1)} ${units[i]}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "–";
  return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default function DataRoom({
  initialDocuments,
  lockedCategory,
}: {
  initialDocuments: DataRoomDocument[];
  lockedCategory?: string;
}) {
  const [documents, setDocuments] = useState<DataRoomDocument[]>(initialDocuments);
  const [query, setQuery] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState<DataRoomDocument | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [versions, setVersions] = useState<Record<string, DataRoomVersion[]>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{ name: string; description: string; confidential: boolean }>({
    name: "",
    description: "",
    confidential: false,
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ask, confirmBox] = useConfirm();

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = setTimeout(() => refresh(), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, showDeleted]);

  async function refresh() {
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (lockedCategory) params.set("category", lockedCategory);
    if (showDeleted) params.set("include_deleted", "1");
    const res = await fetch(`/ops/api/documents?${params.toString()}`);
    const d = await res.json();
    setLoading(false);
    if (d.documents) {
      setDocuments(showDeleted ? d.documents.filter((doc: DataRoomDocument) => doc.deleted_at) : d.documents);
    }
  }

  async function toggleExpand(id: string) {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setExpanded(id);
    if (!versions[id]) {
      const res = await fetch(`/ops/api/documents/${id}`);
      const d = await res.json();
      if (d.versions) setVersions((v) => ({ ...v, [id]: d.versions }));
    }
  }

  function startEdit(doc: DataRoomDocument) {
    setError(null);
    setEditingId(doc.id);
    setEditValues({ name: doc.name, description: doc.description ?? "", confidential: doc.confidential });
  }

  async function saveEdit(id: string) {
    setBusyId(id);
    setError(null);
    const res = await fetch(`/ops/api/documents/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(editValues),
    });
    const d = await res.json();
    setBusyId(null);
    if (d.document) {
      setDocuments((prev) => prev.map((doc) => (doc.id === id ? d.document : doc)));
      setEditingId(null);
    } else {
      setError(d.error ?? "Could not save the changes. Try again.");
    }
  }

  async function downloadDoc(doc: DataRoomDocument) {
    if (!doc.current_version) return;
    setBusyId(doc.id);
    setError(null);
    const res = await fetch("/ops/api/documents/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ version_id: doc.current_version.id }),
    });
    const d = await res.json();
    setBusyId(null);
    if (d.url) window.open(d.url, "_blank", "noopener,noreferrer");
    else setError(d.error ?? "Could not get the download link. Try again.");
  }

  async function downloadVersion(versionId: string) {
    const res = await fetch("/ops/api/documents/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ version_id: versionId }),
    });
    const d = await res.json();
    if (d.url) window.open(d.url, "_blank", "noopener,noreferrer");
    else setError(d.error ?? "Could not get the download link. Try again.");
  }

  async function deleteDoc(doc: DataRoomDocument) {
    if (!(await ask({ title: `Delete ${doc.name}?`, body: "It moves to deleted and can be restored later.", yes: "Delete", danger: true }))) return;
    setBusyId(doc.id);
    setError(null);
    const res = await fetch(`/ops/api/documents/${doc.id}`, { method: "DELETE" });
    setBusyId(null);
    if (res.ok) {
      if (showDeleted) refresh();
      else setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } else {
      setError("Could not delete the document. Try again.");
    }
  }

  async function restoreDoc(doc: DataRoomDocument) {
    setBusyId(doc.id);
    setError(null);
    const res = await fetch(`/ops/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ restore: true }),
    });
    setBusyId(null);
    if (res.ok) refresh();
    else setError("Could not restore the document. Try again.");
  }

  function onUploaded(doc: DataRoomDocument) {
    setUploadOpen(false);
    setReplaceTarget(null);
    setDocuments((prev) => {
      const exists = prev.some((d) => d.id === doc.id);
      return exists ? prev.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...prev];
    });
    setVersions((v) => {
      const rest = { ...v };
      delete rest[doc.id];
      return rest;
    });
  }

  const editing = documents.find((doc) => doc.id === editingId) ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Field compact type="search" label="Search documents" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full sm:w-64" />
        <Checkbox label="Show deleted" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
        {loading && (
          <p role="status" className="text-sm text-fg2">
            Loading…
          </p>
        )}
        <Pill small icon="plus" className="sm:ml-auto" onClick={() => setUploadOpen(true)}>
          Upload
        </Pill>
      </div>

      {error && !editing ? (
        <Notice tone="red" icon="alert">
          {error}
        </Notice>
      ) : null}

      {documents.length === 0 ? (
        <Card as="div">
          <EmptyCopy
            icon="doc"
            title={showDeleted ? "Nothing deleted" : "No documents"}
            body={query.trim() ? "Nothing matches that search." : showDeleted ? undefined : "Upload one to get started."}
          />
        </Card>
      ) : (
        <Table
          minWidth={880}
          head={[
            { label: "Name" },
            ...(lockedCategory ? [] : [{ label: "Category" }]),
            { label: "Version" },
            { label: "Size" },
            { label: "Updated" },
            { label: "", spoken: "Actions" },
          ]}
        >
          {documents.map((doc) => (
            <Fragment key={doc.id}>
              <tr>
                <Td>
                  <button
                    type="button"
                    onClick={() => toggleExpand(doc.id)}
                    aria-expanded={expanded === doc.id}
                    className="-my-3 py-3 text-left font-semibold underline underline-offset-4"
                  >
                    {doc.name}
                  </button>
                  {doc.description && <p className="mt-1 max-w-md text-sm text-fg2">{doc.description}</p>}
                  {doc.confidential || doc.deleted_at ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {doc.confidential && <StatusPill label="Confidential" tone="pink" />}
                      {doc.deleted_at && <StatusPill label="Deleted" />}
                    </div>
                  ) : null}
                </Td>
                {!lockedCategory && <Td className="whitespace-nowrap text-fg2">{categoryName(doc.category)}</Td>}
                <Td className="whitespace-nowrap text-fg2">{doc.current_version?.version_label ?? "–"}</Td>
                <Td className="whitespace-nowrap text-fg2">{formatBytes(doc.current_version?.size ?? null)}</Td>
                <Td className="whitespace-nowrap text-fg2">{formatDate(doc.updated_at)}</Td>
                <Td>
                  <div className="-my-3 flex items-center justify-end">
                    {doc.deleted_at ? (
                      <TextButton onClick={() => restoreDoc(doc)} disabled={busyId === doc.id}>
                        Restore
                      </TextButton>
                    ) : (
                      <>
                        <TextButton onClick={() => downloadDoc(doc)} disabled={!doc.current_version || busyId === doc.id}>
                          Download
                        </TextButton>
                        <TextButton onClick={() => setReplaceTarget(doc)}>Replace</TextButton>
                        <TextButton onClick={() => startEdit(doc)}>Edit</TextButton>
                        <TextButton onClick={() => deleteDoc(doc)} disabled={busyId === doc.id} className="text-red-ink">
                          Delete
                        </TextButton>
                      </>
                    )}
                  </div>
                </Td>
              </tr>
              {expanded === doc.id && (
                <tr>
                  <td colSpan={lockedCategory ? 5 : 6} className="bg-grey px-4 py-4">
                    <p className="text-sm font-semibold">Version history</p>
                    {!versions[doc.id] ? (
                      <p className="mt-1 text-sm text-fg2">Loading…</p>
                    ) : versions[doc.id].length === 0 ? (
                      <p className="mt-1 text-sm text-fg2">No versions</p>
                    ) : (
                      <ul>
                        {versions[doc.id].map((v) => (
                          <li key={v.id} className="flex min-h-11 flex-wrap items-center gap-x-4 text-sm text-fg2">
                            <span className="font-semibold text-fg1">{v.version_label ?? "–"}</span>
                            <span>{formatBytes(v.size)}</span>
                            <span>{v.uploaded_by ?? "–"}</span>
                            <span>{formatDate(v.uploaded_at)}</span>
                            {v.id === doc.current_version_id && <StatusPill label="Current" tone="mint" />}
                            <TextButton onClick={() => downloadVersion(v.id)}>Download</TextButton>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </Table>
      )}

      {editing && (
        <Dialog label={`Edit ${editing.name}`} onClose={() => (busyId ? undefined : setEditingId(null))}>
          <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">Edit document</h2>
          <div className="mt-5 space-y-5">
            <Field label="Name" value={editValues.name} onChange={(e) => setEditValues((v) => ({ ...v, name: e.target.value }))} />
            <TextArea label="Description" value={editValues.description} onChange={(e) => setEditValues((v) => ({ ...v, description: e.target.value }))} />
            <Checkbox label="Confidential" checked={editValues.confidential} onChange={(e) => setEditValues((v) => ({ ...v, confidential: e.target.checked }))} />
          </div>
          {error && (
            <Notice tone="red" icon="alert" className="mt-5">
              {error}
            </Notice>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <Pill variant="secondary" onClick={() => setEditingId(null)} disabled={busyId === editing.id}>
              Cancel
            </Pill>
            <Pill onClick={() => saveEdit(editing.id)} busy={busyId === editing.id}>
              {busyId === editing.id ? "Saving…" : "Save"}
            </Pill>
          </div>
        </Dialog>
      )}

      {uploadOpen && (
        <DataRoomUploadModal
          mode="new"
          lockedCategory={lockedCategory}
          onClose={() => setUploadOpen(false)}
          onDone={onUploaded}
        />
      )}
      {replaceTarget && (
        <DataRoomUploadModal
          mode="replace"
          existingDoc={replaceTarget}
          onClose={() => setReplaceTarget(null)}
          onDone={onUploaded}
        />
      )}
      {confirmBox}
    </div>
  );
}
