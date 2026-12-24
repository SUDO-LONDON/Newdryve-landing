"use client";

import { useEffect, useState } from "react";
import type { Founder, OpsActivity, OpsBoard, OpsField, OpsItem, OpsNote } from "@/lib/ops/types";
import { itemValue } from "@/components/ops/format";
import FieldInput from "@/components/ops/FieldInput";
import { Card, Notice, Pill, Sheet, StatusPill, TextArea, useConfirm } from "@/components/organisations/ui";

// Slide-over detail panel: edit any field, read the activity log, add notes.
export default function ItemDrawer({
  board,
  fields,
  founders,
  itemId,
  onClose,
  onSaved,
  onDeleted,
}: {
  board: OpsBoard;
  fields: OpsField[];
  founders: Founder[];
  itemId: string;
  onClose: () => void;
  onSaved: (item: OpsItem) => void;
  onDeleted: (id: string) => void;
}) {
  const [item, setItem] = useState<OpsItem | null>(null);
  const [notes, setNotes] = useState<OpsNote[]>([]);
  const [activity, setActivity] = useState<OpsActivity[]>([]);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ask, confirmBox] = useConfirm();

  useEffect(() => {
    // Note: `loading` starts true and this drawer is mounted with key={itemId}
    // by the parent, so it remounts per item — no synchronous setState needed
    // here to reset it (which React 19 flags as a cascading render).
    let active = true;
    fetch(`/ops/api/items/${itemId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setItem(d.item);
        setNotes(d.notes ?? []);
        setActivity(d.activity ?? []);
        const initial: Record<string, unknown> = {};
        for (const f of fields) initial[f.key] = itemValue(d.item, f.key) ?? "";
        setValues(initial);
        setDirty(false);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [itemId, fields]);

  function setValue(key: string, v: unknown) {
    setValues((prev) => ({ ...prev, [key]: v }));
    setDirty(true);
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/ops/api/items/${itemId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ values }),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (d.item) {
      setItem(d.item);
      setDirty(false);
      onSaved(d.item);
      // refresh activity
      fetch(`/ops/api/items/${itemId}`)
        .then((r) => r.json())
        .then((x) => setActivity(x.activity ?? []));
    } else {
      setError(d.error ?? "Could not save the changes. Try again.");
    }
  }

  async function addNote() {
    const text = noteText.trim();
    if (!text || addingNote) return;
    setAddingNote(true);
    try {
      const res = await fetch(`/ops/api/notes`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ item_id: itemId, body: text }),
      });
      const d = await res.json().catch(() => ({}));
      if (d.note) {
        setNotes((n) => [d.note, ...n]);
        setNoteText("");
      }
    } finally {
      setAddingNote(false);
    }
  }

  async function del() {
    if (!(await ask({ title: "Delete this item?", body: "It moves to deleted and can be restored later.", yes: "Delete", danger: true }))) return;
    const res = await fetch(`/ops/api/items/${itemId}`, { method: "DELETE" });
    if (res.ok) {
      onDeleted(itemId);
      onClose();
    } else {
      setError("Could not delete this item. Try again.");
    }
  }

  return (
    <>
      <Sheet title={board.name} open onClose={onClose}>
        {loading || !item ? (
          <p className="text-[15px] text-fg2">Loading…</p>
        ) : (
          <div className="space-y-8">
            <div className="space-y-5">
              {fields.map((f) => (
                <FieldInput
                  key={f.key}
                  field={f}
                  board={board}
                  founders={founders}
                  value={values[f.key]}
                  onChange={(v) => setValue(f.key, v)}
                  help={
                    f.is_sensitive || f.note ? (
                      <>
                        {f.is_sensitive ? <StatusPill label="Personal data" tone="pink" className="mr-2 align-middle" /> : null}
                        {f.note}
                      </>
                    ) : undefined
                  }
                />
              ))}
            </div>

            {error ? (
              <Notice tone="red" icon="alert">
                {error}
              </Notice>
            ) : null}

            {dirty && (
              <div className="sticky -bottom-5 z-10 -mx-5 border-t-[1.5px] border-line bg-card px-5 py-3">
                <Pill onClick={save} busy={saving} full>
                  {saving ? "Saving…" : "Save changes"}
                </Pill>
              </div>
            )}

            <section className="space-y-3">
              <TextArea label="Notes" rows={2} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add a note…" />
              <Pill variant="secondary" small onClick={addNote} busy={addingNote}>
                {addingNote ? "Adding…" : "Add"}
              </Pill>
              <ul className="space-y-2">
                {notes.map((n) => (
                  <Card key={n.id} as="li" tone="grey" radius="tile" pad="p-4">
                    <p className="whitespace-pre-wrap text-[15px] leading-[21px]">{n.body}</p>
                    <p className="mt-1 text-sm text-fg2">
                      {n.author_email} · {new Date(n.created_at).toLocaleString("en-GB")}
                    </p>
                  </Card>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="text-[15px] font-semibold">Activity</h3>
              <ul className="mt-2">
                {activity.map((a) => (
                  <li key={a.id} className="border-t-[1.5px] border-line py-2.5 text-sm text-fg2">
                    <span className="block text-fg1">
                      {a.kind === "created" && "Created the item"}
                      {a.kind === "deleted" && "Deleted the item"}
                      {a.kind === "restored" && "Restored the item"}
                      {a.kind === "note_added" && "Added a note"}
                      {a.kind === "stage_change" && `Moved to ${a.new_value ?? "no stage"}`}
                      {a.kind === "field_change" && `Changed ${a.field}: ${a.old_value || "empty"} to ${a.new_value || "empty"}`}
                    </span>
                    {a.actor_email ?? "system"} · {new Date(a.created_at).toLocaleString("en-GB")}
                  </li>
                ))}
                {activity.length === 0 && <li className="text-sm text-fg2">No activity yet</li>}
              </ul>
            </section>

            <Pill variant="danger" small icon="trash" onClick={del}>
              Delete item
            </Pill>
          </div>
        )}
      </Sheet>
      {confirmBox}
    </>
  );
}
