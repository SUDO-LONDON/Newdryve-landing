"use client";

// Delivery pipeline — replaces the flat weekly-KPI list.
//
// The unit of work is a node in a dependency graph rather than a checklist row.
// Ticking a node is only possible once its prerequisites are done, and doing so
// unlocks downstream work and pings its owner on Discord. That makes the handoff
// between the three tracks explicit instead of relying on someone remembering to
// tell the next person they are unblocked.

import { useMemo, useState } from "react";
import type {
  Founder,
  OpsPipelineEdge,
  OpsPipelineNode,
  PipelineTrack,
} from "@/lib/ops/types";
import { PIPELINE_TRACKS } from "@/lib/ops/types";
import {
  blockedBy,
  bottlenecks,
  buildGraph,
  criticalPath,
  ownerStats,
  statusMap,
  trackProgress,
  wouldUnlock,
} from "@/lib/ops/pipeline";
import PipelineGraph from "@/components/ops/PipelineGraph";
import { Card, CardHeader, Checkbox, Dialog, Field, InfoButton, Notice, Pill, ProgressBar, Row, Select, Table, Td, TextButton, useConfirm } from "@/components/organisations/ui";

const TRACK_NAME: Record<PipelineTrack, string> = { frontend: "Frontend", backend: "Backend", cloud: "Cloud", ops: "Ops" };
const tasks = (n: number) => `${n} task${n === 1 ? "" : "s"}`;

type Flash = { tone: "ok" | "warn" | "error"; text: string };

export default function PipelinePanel({
  initialNodes,
  initialEdges,
  founders,
  isCeo,
  currentEmail,
}: {
  initialNodes: OpsPipelineNode[];
  initialEdges: OpsPipelineEdge[];
  founders: Founder[];
  isCeo: boolean;
  currentEmail: string;
}) {
  const [nodes, setNodes] = useState<OpsPipelineNode[]>(initialNodes);
  const [edges, setEdges] = useState<OpsPipelineEdge[]>(initialEdges);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [ask, confirmBox] = useConfirm();

  const graph = useMemo(() => buildGraph(nodes, edges), [nodes, edges]);
  const statuses = useMemo(() => statusMap(graph), [graph]);
  const tracks = useMemo(() => trackProgress(graph), [graph]);
  const tops = useMemo(() => bottlenecks(graph).slice(0, 3), [graph]);
  const path = useMemo(() => criticalPath(graph), [graph]);
  const stats = useMemo(() => ownerStats(graph), [graph]);

  const nameFor = useMemo(() => {
    const map = new Map(founders.map((f) => [f.email.toLowerCase(), f.name || f.email]));
    return (email: string | null) =>
      email ? (map.get(email.toLowerCase()) ?? email) : "Unassigned";
  }, [founders]);

  const doneCount = nodes.filter((n) => n.done).length;
  const selected = selectedKey ? graph.byKey.get(selectedKey) : null;

  function canToggle(node: OpsPipelineNode): boolean {
    if (statuses.get(node.key) === "blocked" && !node.done) return false;
    if (isCeo) return true;
    return !!node.owner_email && node.owner_email.toLowerCase() === currentEmail.toLowerCase();
  }

  async function toggle(node: OpsPipelineNode) {
    const nextDone = !node.done;
    // Name the consequence before the request so the flash is truthful even if
    // the notification itself later fails.
    const willUnlock = nextDone ? wouldUnlock(graph, node.key) : [];

    setBusyKey(node.key);
    setFlash(null);
    const res = await fetch(`/ops/api/pipeline/${node.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ done: nextDone }),
    });
    const d = await res.json().catch(() => ({}));
    setBusyKey(null);

    if (!res.ok) {
      setFlash({ tone: "error", text: d.error ?? "Could not update that task" });
      return;
    }

    if (Array.isArray(d.nodes)) setNodes(d.nodes as OpsPipelineNode[]);
    else setNodes((prev) => prev.map((n) => (n.id === node.id ? (d.node as OpsPipelineNode) : n)));

    if (!nextDone) {
      setFlash({ tone: "warn", text: `Reopened ${node.title}.` });
      return;
    }
    if (willUnlock.length === 0) {
      setFlash({ tone: "ok", text: `${node.title} is done. Nothing new unlocked.` });
      return;
    }

    const who = [...new Set(willUnlock.map((n) => nameFor(n.owner_email)))].join(", ");
    const notified = typeof d.notified === "string" ? d.notified : null;
    if (notified === "sent") {
      setFlash({
        tone: "ok",
        text: `Unlocked ${tasks(willUnlock.length)} for ${who}. Discord notified.`,
      });
    } else if (notified === "not_configured") {
      setFlash({
        tone: "warn",
        text: `Unlocked ${tasks(willUnlock.length)} for ${who}. Discord is not set up, so tell them yourself.`,
      });
    } else {
      setFlash({
        tone: "warn",
        text: `Unlocked ${tasks(willUnlock.length)} for ${who}, but the Discord ping failed. Tell them yourself.`,
      });
    }
  }

  async function assignOwner(node: OpsPipelineNode, email: string) {
    setBusyKey(node.key);
    const res = await fetch(`/ops/api/pipeline/${node.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ owner_email: email }),
    });
    const d = await res.json().catch(() => ({}));
    setBusyKey(null);
    if (!res.ok) return setFlash({ tone: "error", text: d.error ?? "Could not reassign" });
    setNodes((prev) => prev.map((n) => (n.id === node.id ? (d.node as OpsPipelineNode) : n)));
  }

  async function removeNode(node: OpsPipelineNode) {
    if (!(await ask({ title: `Delete ${node.title}?`, body: "Tasks waiting on it are released. This cannot be undone.", yes: "Delete", danger: true }))) return;
    setBusyKey(node.key);
    const res = await fetch(`/ops/api/pipeline/${node.id}`, { method: "DELETE" });
    const d = await res.json().catch(() => ({}));
    setBusyKey(null);
    if (!res.ok) return setFlash({ tone: "error", text: d.error ?? "Could not delete" });
    setNodes((prev) => prev.filter((n) => n.id !== node.id));
    setEdges((prev) => prev.filter((e) => e.from_key !== node.key && e.to_key !== node.key));
    if (selectedKey === node.key) setSelectedKey(null);
  }

  return (
    <section id="pipeline" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 text-[15px] text-fg2">
          <p>
            {doneCount} of {nodes.length} done
          </p>
          <InfoButton about="how tasks unlock">A task can be ticked only when everything it depends on is done.</InfoButton>
        </div>
        {isCeo && (
          <Pill small icon="plus" onClick={() => setShowAdd(true)}>
            Add task
          </Pill>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tracks.map((t) => (
          <Card key={t.track} as="div" radius="tile" pad="p-4">
            <p className="font-heading text-[26px] leading-[30px] tracking-[-0.02em]">
              {t.done}/{t.total}
            </p>
            <p className="mb-3 mt-1 text-[13.5px] text-fg2">{TRACK_NAME[t.track]}</p>
            <ProgressBar label={`${TRACK_NAME[t.track]} done`} value={t.total ? (t.done / t.total) * 100 : 0} />
          </Card>
        ))}
      </div>

      {flash && (
        <Notice
          tone={flash.tone === "ok" ? "mint" : flash.tone === "warn" ? "amber" : "red"}
          icon={flash.tone === "ok" ? "check" : flash.tone === "warn" ? "info" : "alert"}
          role={flash.tone === "error" ? "alert" : "status"}
        >
          {flash.text}
        </Notice>
      )}

      {isCeo && showAdd && (
        <AddNodeForm
          founders={founders}
          nodes={nodes}
          onClose={() => setShowAdd(false)}
          onCreated={(node, newEdges) => {
            setNodes((prev) => [...prev, node]);
            setEdges((prev) => [...prev, ...newEdges]);
            setShowAdd(false);
            setFlash({ tone: "ok", text: `Added ${node.title}.` });
          }}
        />
      )}

      <PipelineGraph
        graph={graph}
        statuses={statuses}
        ownerName={nameFor}
        canToggle={canToggle}
        busyKey={busyKey}
        onToggle={toggle}
        onSelect={(key) => setSelectedKey((prev) => (prev === key ? null : key))}
        selectedKey={selectedKey}
      />

      {selected && (
        <NodeDetail
          node={selected}
          blockers={blockedBy(graph, selected.key)}
          unlocks={wouldUnlock(graph, selected.key)}
          ownerName={nameFor}
          founders={founders}
          isCeo={isCeo}
          busy={busyKey === selected.key}
          onAssign={(email) => assignOwner(selected, email)}
          onDelete={() => removeNode(selected)}
          onClose={() => setSelectedKey(null)}
        />
      )}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Finish these next" note="Most unlocked first" />
          <div className="mt-3">
            {tops.map(({ node, downstream }, i) => (
              <Row key={node.key} first={i === 0} title={node.title} sub={nameFor(node.owner_email)} right={`Frees ${downstream}`} />
            ))}
            {tops.length === 0 && (
              <p className="text-[15px] text-fg2">{nodes.length === 0 ? "No tasks yet" : "Nothing is ready. Everything is done or blocked."}</p>
            )}
          </div>
          {path.length > 0 && (
            <p className="mt-3 border-t-[1.5px] border-line pt-3 text-sm leading-5 text-fg2">
              <span className="font-semibold text-fg1">Longest chain left, {tasks(path.length)}:</span> {path.map((n) => n.title).join(", then ")}
            </p>
          )}
        </Card>

        <Card pad="pt-5 pb-1">
          <div className="flex items-center justify-between px-5">
            <CardHeader title="By person" />
            <InfoButton about="average time">Average time counts from when a task could be started, not when it was created.</InfoButton>
          </div>
          <Table
            flat
            minWidth={420}
            head={[
              { label: "Person" },
              { label: "Done", right: true },
              { label: "Ready", right: true },
              { label: "Blocking", right: true },
              { label: "Average", right: true },
            ]}
          >
            {stats.map((s) => (
              <tr key={s.email || "unassigned"}>
                <Td className="font-semibold">{nameFor(s.email || null)}</Td>
                <Td right>
                  {s.done}/{s.total}
                </Td>
                <Td right>{s.ready}</Td>
                <Td right className={s.blocking > 0 ? "font-semibold" : undefined}>
                  {s.blocking}
                </Td>
                <Td right>{s.avgCycleHours === null ? "–" : `${s.avgCycleHours.toFixed(1)}h`}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
      {confirmBox}
    </section>
  );
}

function TaskList({ title, empty, list, ownerName }: { title: string; empty: string; list: OpsPipelineNode[]; ownerName: (email: string | null) => string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-fg2">{title}</p>
      {list.length === 0 ? (
        <p className="mt-1 text-[15px]">{empty}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-[15px] leading-[21px]">
          {list.map((n) => (
            <li key={n.key}>
              {n.title} <span className="text-fg2">({ownerName(n.owner_email)})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NodeDetail({
  node,
  blockers,
  unlocks,
  ownerName,
  founders,
  isCeo,
  busy,
  onAssign,
  onDelete,
  onClose,
}: {
  node: OpsPipelineNode;
  blockers: OpsPipelineNode[];
  unlocks: OpsPipelineNode[];
  ownerName: (email: string | null) => string;
  founders: Founder[];
  isCeo: boolean;
  busy: boolean;
  onAssign: (email: string) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <Card>
      <CardHeader title={node.title} action={<TextButton onClick={onClose}>Close</TextButton>} />
      {node.dod && (
        <p className="mt-2 text-[15px] leading-[22px]">
          <span className="font-semibold">Done when:</span> {node.dod}
        </p>
      )}
      {node.detail && <p className="mt-2 text-sm leading-5 text-fg2">{node.detail}</p>}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <TaskList title="Waiting on" empty="Nothing. This can start now." list={blockers} ownerName={ownerName} />
        <TaskList title="Unlocks when done" empty="Nothing straight away" list={unlocks} ownerName={ownerName} />
      </div>

      {isCeo && (
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <Select label="Owner" value={node.owner_email ?? ""} disabled={busy} onChange={(e) => onAssign(e.target.value)} className="w-full sm:w-72">
            <option value="">Unassigned</option>
            {node.owner_email && !founders.some((f) => f.email === node.owner_email) ? <option value={node.owner_email}>{ownerName(node.owner_email)}</option> : null}
            {founders.map((f) => (
              <option key={f.email} value={f.email}>
                {f.name || f.email}
                {f.role ? ` (${f.role})` : ""}
              </option>
            ))}
          </Select>
          <Pill small variant="danger" icon="trash" onClick={onDelete} disabled={busy}>
            Delete task
          </Pill>
        </div>
      )}
    </Card>
  );
}

function AddNodeForm({
  founders,
  nodes,
  onCreated,
  onClose,
}: {
  founders: Founder[];
  nodes: OpsPipelineNode[];
  onCreated: (node: OpsPipelineNode, edges: OpsPipelineEdge[]) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [dod, setDod] = useState("");
  const [track, setTrack] = useState<PipelineTrack>("frontend");
  const [owner, setOwner] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dependsOn, setDependsOn] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Slug derived from the title so the CEO never has to invent a key, but it
  // stays stable afterwards because seeds and edges reference it.
  const key = useMemo(
    () =>
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60),
    [title]
  );

  async function submit() {
    if (!title.trim()) return setError("Give the task a title");
    if (!key) return setError("Title must contain letters or numbers");
    setSaving(true);
    setError(null);
    const res = await fetch("/ops/api/pipeline", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        key,
        title: title.trim(),
        dod: dod.trim() || undefined,
        track,
        owner_email: owner || undefined,
        due_date: dueDate || undefined,
        depends_on: dependsOn,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok || !d.node) return setError(d.error ?? "Could not add the task");
    onCreated(
      d.node as OpsPipelineNode,
      dependsOn.map((from) => ({
        id: `${from}->${key}`,
        from_key: from,
        to_key: key,
        created_by: null,
        created_at: new Date().toISOString(),
      }))
    );
    setTitle("");
    setDod("");
    setDependsOn([]);
  }

  return (
    <Dialog label="Add task" onClose={() => (saving ? undefined : onClose())}>
      <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">Add task</h2>
      <div className="mt-5 space-y-5">
        <Field label="Task" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Deploy worker and cron services" help={key ? `Key: ${key}` : undefined} />
        <Field label="Done when" optional value={dod} onChange={(e) => setDod(e.target.value)} placeholder="The agreed condition for ticking it" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Select label="Track" value={track} onChange={(e) => setTrack(e.target.value as PipelineTrack)}>
            {PIPELINE_TRACKS.map((t) => (
              <option key={t} value={t}>
                {TRACK_NAME[t]}
              </option>
            ))}
          </Select>
          <Field label="Due" optional type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <Select label="Owner" value={owner} onChange={(e) => setOwner(e.target.value)}>
          <option value="">Unassigned</option>
          {founders.map((f) => (
            <option key={f.email} value={f.email}>
              {f.name || f.email}
            </option>
          ))}
        </Select>
        {nodes.length > 0 && (
          <fieldset>
            <legend className="text-[15px] font-semibold">
              Depends on <span className="font-normal text-fg2">(optional)</span>
            </legend>
            <div className="mt-1.5 max-h-52 overflow-y-auto rounded-field border-[1.5px] border-line px-4 py-1">
              {nodes.map((n) => (
                <Checkbox
                  key={n.key}
                  label={n.title}
                  checked={dependsOn.includes(n.key)}
                  onChange={(e) => setDependsOn((prev) => (e.target.checked ? [...prev, n.key] : prev.filter((k) => k !== n.key)))}
                />
              ))}
            </div>
          </fieldset>
        )}
      </div>
      {error && (
        <Notice tone="red" icon="alert" className="mt-5">
          {error}
        </Notice>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Pill variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Pill>
        <Pill onClick={submit} busy={saving}>
          {saving ? "Adding…" : "Add task"}
        </Pill>
      </div>
    </Dialog>
  );
}
