"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Founder, OpsBoard, OpsField, OpsItem } from "@/lib/ops/types";
import { formatValue, itemMatchesQuery, itemValue, primaryFieldKey } from "@/components/ops/format";
import StageBadge from "@/components/ops/StageBadge";
import ItemDrawer from "@/components/ops/ItemDrawer";
import CsvImportDialog from "@/components/ops/CsvImportDialog";
import NewItemModal from "@/components/ops/NewItemModal";
import { BackLink, Card, EmptyCopy, Field, IconButton, Notice, PageHeading, Pill, Segmented, Select, Table, Td, TextButton, Tick, useConfirm } from "@/components/organisations/ui";

type ViewMode = "kanban" | "table";
interface ViewState {
  mode: ViewMode;
  query: string;
  stageFilter: string;
  ownerFilter: string;
  sortKey: string;
  sortDir: "asc" | "desc";
}

const DEFAULT_VIEW: ViewState = {
  mode: "kanban",
  query: "",
  stageFilter: "",
  ownerFilter: "",
  sortKey: "updated_at",
  sortDir: "desc",
};

export default function Board({
  board,
  fields,
  founders,
  initialItems,
  initialView,
  moduleName,
}: {
  board: OpsBoard;
  fields: OpsField[];
  founders: Founder[];
  initialItems: OpsItem[];
  initialView: Partial<ViewState> | null;
  /** The outreach group this board sits in, for the breadcrumb. */
  moduleName?: string;
}) {
  const [items, setItems] = useState<OpsItem[]>(initialItems);
  const [view, setView] = useState<ViewState>({ ...DEFAULT_VIEW, ...(initialView ?? {}) });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [quickText, setQuickText] = useState("");
  const [quickBusy, setQuickBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, confirmBox] = useConfirm();
  // Steady, so the open item does not take the focus back each time the board changes.
  const closeDrawer = useCallback(() => setDrawerId(null), []);

  const primaryKey = useMemo(() => primaryFieldKey(fields), [fields]);
  // Quick add: one line, Enter, done. Offered when the only thing a new item
  // needs is its name (and a stage, which takes the first one).
  const quickAddField = useMemo(() => {
    const primary = fields.find((f) => f.key === primaryKey);
    const otherRequired = fields.some((f) => f.required && f.key !== primaryKey && f.type !== "stage");
    return primary && primary.type === "text" && !otherRequired ? primary : null;
  }, [fields, primaryKey]);
  // Columns shown in table / on cards: skip long text for compactness.
  const compactFields = useMemo(
    () => fields.filter((f) => f.type !== "longtext").slice(0, 7),
    [fields]
  );

  // Persist view (debounced) to ops_user_prefs.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = setTimeout(() => {
      fetch("/ops/api/prefs", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ board_id: board.id, view }),
      });
    }, 600);
    return () => clearTimeout(t);
  }, [view, board.id]);

  const filtered = useMemo(() => {
    let list = items.filter((i) => itemMatchesQuery(i, fields, view.query));
    if (view.stageFilter) list = list.filter((i) => i.stage === view.stageFilter);
    if (view.ownerFilter) list = list.filter((i) => i.owner_email === view.ownerFilter);
    const field = fields.find((f) => f.key === view.sortKey);
    list = [...list].sort((a, b) => {
      const av =
        view.sortKey === "updated_at"
          ? a.updated_at
          : field
          ? itemValue(a, view.sortKey)
          : a.updated_at;
      const bv =
        view.sortKey === "updated_at"
          ? b.updated_at
          : field
          ? itemValue(b, view.sortKey)
          : b.updated_at;
      const cmp = String(av ?? "").localeCompare(String(bv ?? ""), "en-GB", { numeric: true });
      return view.sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [items, fields, view]);

  const setV = (patch: Partial<ViewState>) => setView((v) => ({ ...v, ...patch }));

  // ---- mutations ----------------------------------------------------------
  async function patchItem(id: string, values: Record<string, unknown>) {
    // optimistic
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              stage: "stage" in values ? (values.stage as string) : i.stage,
              owner_email: "owner" in values ? (values.owner as string) : i.owner_email,
              next_action: "next_action" in values ? (values.next_action as string) : i.next_action,
              next_action_date:
                "next_action_date" in values ? (values.next_action_date as string) : i.next_action_date,
              data: { ...i.data, ...stripPromoted(values) },
            }
          : i
      )
    );
    const res = await fetch(`/ops/api/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ values }),
    });
    const d = await res.json();
    if (d.item) setItems((prev) => prev.map((i) => (i.id === id ? d.item : i)));
  }

  async function createItem(values: Record<string, unknown>): Promise<boolean> {
    setError(null);
    const res = await fetch("/ops/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ board_id: board.id, values }),
    });
    const d = await res.json().catch(() => ({}));
    if (d.item) {
      setItems((prev) => [d.item, ...prev]);
      setShowNew(false);
      return true;
    }
    setError(d.error ?? "Could not create the item. Try again.");
    return false;
  }

  async function quickAdd() {
    const text = quickText.trim();
    if (!text || !quickAddField || quickBusy) return;
    setQuickBusy(true);
    try {
      const values: Record<string, unknown> = { [quickAddField.key]: text };
      if (fields.some((f) => f.key === "stage")) values.stage = board.stages[0] ?? "";
      if (await createItem(values)) setQuickText("");
    } finally {
      setQuickBusy(false);
    }
  }

  async function bulk(action: "stage" | "owner" | "delete", value?: string) {
    const ids = [...selected];
    if (!ids.length) return;
    await fetch("/ops/api/items/bulk", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids, action, value }),
    });
    if (action === "delete") {
      setItems((prev) => prev.filter((i) => !selected.has(i.id)));
    } else {
      setItems((prev) =>
        prev.map((i) =>
          selected.has(i.id)
            ? action === "stage"
              ? { ...i, stage: value ?? i.stage }
              : { ...i, owner_email: value ?? null }
            : i
        )
      );
    }
    setSelected(new Set());
  }

  function toggleSel(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  // ---- render -------------------------------------------------------------
  return (
    <div className="space-y-5">
      <header>
        <BackLink href="/ops/outreach">{moduleName ? `Outreach, ${moduleName}` : "Outreach"}</BackLink>
        <PageHeading
          title={board.name}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/ops/api/export?board_id=${board.id}`}
                className="inline-flex min-h-11 items-center rounded-inner px-2 text-[15px] font-semibold underline underline-offset-4"
              >
                Export CSV
              </a>
              <Pill small variant="secondary" onClick={() => setShowImport(true)}>
                Import CSV
              </Pill>
              <Pill small icon="plus" onClick={() => setShowNew(true)}>
                New item
              </Pill>
            </div>
          }
        >
          {board.description}
        </PageHeading>

        {quickAddField && (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void quickAdd();
            }}
          >
            <Field
              compact
              label={`Quick add: ${quickAddField.label}`}
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              disabled={quickBusy}
              placeholder={board.id === "ideas" ? "Got an idea? Type it and press Enter" : `Quick add: type the ${quickAddField.label.toLowerCase()} and press Enter`}
              className="min-w-0 flex-1"
            />
            <Pill type="submit" small variant="secondary" busy={quickBusy} disabled={!quickText.trim()}>
              {quickBusy ? "Adding…" : "Add"}
            </Pill>
          </form>
        )}
      </header>

      {error && !showNew ? (
        <Notice tone="red" icon="alert">
          {error}
        </Notice>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Field compact type="search" label="Search" value={view.query} onChange={(e) => setV({ query: e.target.value })} className="w-full sm:w-56" />
        <Select compact label="Stage" value={view.stageFilter} onChange={(e) => setV({ stageFilter: e.target.value })}>
          <option value="">All stages</option>
          {board.stages.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select compact label="Owner" value={view.ownerFilter} onChange={(e) => setV({ ownerFilter: e.target.value })}>
          <option value="">All owners</option>
          {founders.map((f) => (
            <option key={f.email} value={f.email}>
              {f.name ?? f.email}
            </option>
          ))}
        </Select>
        <Select compact label="Sort by" value={view.sortKey} onChange={(e) => setV({ sortKey: e.target.value })}>
          <option value="updated_at">Sort by last updated</option>
          {fields
            .filter((f) => f.type !== "longtext")
            .map((f) => (
              <option key={f.key} value={f.key}>
                Sort by {f.label.toLowerCase()}
              </option>
            ))}
        </Select>
        <IconButton
          icon="down"
          label={view.sortDir === "asc" ? "Lowest first. Change to highest first" : "Highest first. Change to lowest first"}
          title={view.sortDir === "asc" ? "Lowest first" : "Highest first"}
          onClick={() => setV({ sortDir: view.sortDir === "asc" ? "desc" : "asc" })}
          className={view.sortDir === "asc" ? "rotate-180" : undefined}
        />
        <div className="sm:ml-auto">
          <Segmented
            label="View"
            value={view.mode}
            onChange={(mode) => setV({ mode })}
            options={[
              { value: "kanban", label: "Board" },
              { value: "table", label: "Table" },
            ]}
          />
        </div>
      </div>

      {selected.size > 0 ? (
        <Card as="div" tone="mint" radius="tile" pad="px-4 py-3" className="flex flex-wrap items-center gap-2">
          <p className="mr-2 text-[15px] font-semibold">{selected.size} selected</p>
          <Select compact label="Move to stage" value="" onChange={(e) => e.target.value && bulk("stage", e.target.value)}>
            <option value="">Move to stage…</option>
            {board.stages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select compact label="Assign owner" value="" onChange={(e) => e.target.value && bulk("owner", e.target.value)}>
            <option value="">Assign owner…</option>
            {founders.map((f) => (
              <option key={f.email} value={f.email}>
                {f.name ?? f.email}
              </option>
            ))}
          </Select>
          <Pill
            small
            variant="danger"
            onClick={async () => {
              const n = selected.size;
              if (await ask({ title: `Delete ${n} item${n === 1 ? "" : "s"}?`, body: "They move to deleted and can be restored later.", yes: "Delete", danger: true })) void bulk("delete");
            }}
          >
            Delete
          </Pill>
          <TextButton onClick={() => setSelected(new Set())}>Clear</TextButton>
        </Card>
      ) : (
        <div className="flex min-h-11 flex-wrap items-center gap-2 text-sm text-fg2">
          <span>
            {filtered.length} {filtered.length === 1 ? "item" : "items"}
          </span>
          {filtered.length > 0 && <TextButton onClick={() => setSelected(new Set(filtered.map((i) => i.id)))}>Select all shown</TextButton>}
        </div>
      )}

      {view.mode === "kanban" ? (
        <KanbanView
          board={board}
          fields={compactFields}
          primaryKey={primaryKey}
          items={filtered}
          selected={selected}
          onToggle={toggleSel}
          onOpen={setDrawerId}
          onDropStage={(id, stage) => patchItem(id, { stage })}
        />
      ) : (
        <TableView
          fields={compactFields}
          primaryKey={primaryKey}
          items={filtered}
          selected={selected}
          onToggle={toggleSel}
          onOpen={setDrawerId}
        />
      )}

      {showNew && (
        <NewItemModal
          board={board}
          fields={fields}
          founders={founders}
          onCancel={() => setShowNew(false)}
          onCreate={createItem}
        />
      )}

      {showImport && (
        <CsvImportDialog
          board={board}
          fields={fields}
          onClose={() => setShowImport(false)}
          onImported={() => {
            fetch(`/ops/api/items?board_id=${board.id}`)
              .then((r) => r.json())
              .then((d) => setItems(d.items));
          }}
        />
      )}

      {drawerId && (
        <ItemDrawer
          key={drawerId}
          board={board}
          fields={fields}
          founders={founders}
          itemId={drawerId}
          onClose={closeDrawer}
          onSaved={(it) => setItems((prev) => prev.map((i) => (i.id === it.id ? it : i)))}
          onDeleted={(id) => setItems((prev) => prev.filter((i) => i.id !== id))}
        />
      )}
      {confirmBox}
    </div>
  );
}

function stripPromoted(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) {
    if (!["stage", "owner", "next_action", "next_action_date"].includes(k)) out[k] = v;
  }
  return out;
}

// ---- Kanban ---------------------------------------------------------------
function KanbanView({
  board,
  fields,
  primaryKey,
  items,
  selected,
  onToggle,
  onOpen,
  onDropStage,
}: {
  board: OpsBoard;
  fields: OpsField[];
  primaryKey: string;
  items: OpsItem[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDropStage: (id: string, stage: string) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const byStage = (stage: string) => items.filter((i) => (i.stage ?? "") === stage);
  const unstaged = items.filter((i) => !i.stage || !board.stages.includes(i.stage));

  const columns = [...board.stages, ...(unstaged.length ? ["—"] : [])];

  return (
    <div className="relative flex items-start gap-3 overflow-x-auto pb-4">
      {columns.map((stage) => {
        const list = stage === "—" ? unstaged : byStage(stage);
        return (
          <section
            key={stage}
            aria-label={stage === "—" ? "No stage" : stage}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragId && stage !== "—") onDropStage(dragId, stage);
              setDragId(null);
            }}
            className="w-72 shrink-0 rounded-tile bg-grey p-2"
          >
            <div className="flex min-h-11 items-center justify-between px-2 text-[15px] font-semibold">
              <h2>{stage === "—" ? "No stage" : stage}</h2>
              <span className="text-fg2">{list.length}</span>
            </div>
            <div className="space-y-2">
              {list.map((i) => {
                const title = String(itemValue(i, primaryKey) ?? "Untitled");
                const facts = fields
                  .filter((f) => f.key !== primaryKey && f.type !== "stage" && f.type !== "founder_ref")
                  .map((f) => formatValue(f, itemValue(i, f.key)))
                  .filter(Boolean)
                  .slice(0, 3);
                return (
                  <div
                    key={i.id}
                    draggable
                    onDragStart={() => setDragId(i.id)}
                    className="rounded-field border-[1.5px] border-line bg-card p-3 hover:border-fg1"
                  >
                    <div className="flex items-start gap-2.5">
                      <Tick label={`Select ${title}`} checked={selected.has(i.id)} onChange={() => onToggle(i.id)} />
                      <button type="button" onClick={() => onOpen(i.id)} className="min-w-0 flex-1 rounded-inner text-left">
                        <span className="line-clamp-2 text-[15px] font-semibold leading-5">{title}</span>
                        {facts.length > 0 && <span className="mt-1 line-clamp-2 text-sm text-fg2 [overflow-wrap:anywhere]">{facts.join(" · ")}</span>}
                        {i.owner_email && <span className="mt-1 block truncate text-[13px] text-fg3">{i.owner_email}</span>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ---- Table ----------------------------------------------------------------
function TableView({
  fields,
  primaryKey,
  items,
  selected,
  onToggle,
  onOpen,
}: {
  fields: OpsField[];
  primaryKey: string;
  items: OpsItem[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <Card as="div">
        <EmptyCopy icon="search" title="Nothing here" body="No items match, or none have been added yet." />
      </Card>
    );
  }
  return (
    <Table minWidth={Math.max(640, fields.length * 160)} head={[{ label: "", spoken: "Select" }, ...fields.map((f) => ({ label: f.label }))]}>
      {items.map((i) => (
        <tr key={i.id}>
          <Td className="w-12">
            <Tick label={`Select ${String(itemValue(i, primaryKey) ?? "item")}`} checked={selected.has(i.id)} onChange={() => onToggle(i.id)} />
          </Td>
          {fields.map((f) => (
            <Td key={f.key}>
              {f.type === "stage" ? (
                <StageBadge stage={i.stage} />
              ) : f.key === primaryKey ? (
                <button type="button" onClick={() => onOpen(i.id)} className="-my-3 py-3 text-left font-semibold underline underline-offset-4">
                  {String(itemValue(i, f.key) ?? "Untitled")}
                </button>
              ) : (
                <span className="text-fg2">{formatValue(f, itemValue(i, f.key)) || "–"}</span>
              )}
            </Td>
          ))}
        </tr>
      ))}
    </Table>
  );
}
