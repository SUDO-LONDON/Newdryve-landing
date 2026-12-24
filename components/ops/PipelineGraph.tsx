"use client";

// Renders the delivery pipeline as a left-to-right dependency graph.
//
// Layout is computed, not measured: every card is a fixed size and its position
// is a pure function of (depth column, row). That keeps the SVG edge geometry
// exact without ResizeObserver bookkeeping, and makes the whole thing render
// identically on the server-provided first paint.

import { useMemo } from "react";
import type { NodeStatus, OpsPipelineNode } from "@/lib/ops/types";
import { dayLabel } from "@/components/ops/format";
import { columns, type PipelineGraph as Graph } from "@/lib/ops/pipeline";
import { Card, EmptyCopy, StatusPill, Tick, type StatusTone } from "@/components/organisations/ui";

const CARD_W = 244;
const CARD_H = 136;
const COL_GAP = 76;
const ROW_GAP = 18;
const PAD = 8;

const TRACK_LABEL: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  cloud: "Cloud",
  ops: "Ops",
};

const STATUS: Record<NodeStatus, { label: string; tone: StatusTone }> = {
  done: { label: "Done", tone: "mint" },
  ready: { label: "Ready", tone: "forest" },
  blocked: { label: "Blocked", tone: "grey" },
};

type Placed = { node: OpsPipelineNode; x: number; y: number };

export default function PipelineGraph({
  graph,
  statuses,
  ownerName,
  canToggle,
  busyKey,
  onToggle,
  onSelect,
  selectedKey,
}: {
  graph: Graph;
  statuses: Map<string, NodeStatus>;
  ownerName: (email: string | null) => string;
  canToggle: (node: OpsPipelineNode) => boolean;
  busyKey: string | null;
  onToggle: (node: OpsPipelineNode) => void;
  onSelect: (key: string) => void;
  selectedKey: string | null;
}) {
  const { placed, byKey, width, height } = useMemo(() => {
    const cols = columns(graph);
    const list: Placed[] = [];
    cols.forEach((col, ci) => {
      col.forEach((node, ri) => {
        list.push({
          node,
          x: PAD + ci * (CARD_W + COL_GAP),
          y: PAD + ri * (CARD_H + ROW_GAP),
        });
      });
    });
    const rows = Math.max(1, ...cols.map((c) => c.length));
    return {
      placed: list,
      byKey: new Map(list.map((p) => [p.node.key, p])),
      width: PAD * 2 + cols.length * CARD_W + Math.max(0, cols.length - 1) * COL_GAP,
      height: PAD * 2 + rows * CARD_H + Math.max(0, rows - 1) * ROW_GAP,
    };
  }, [graph]);

  // One path per edge, drawn behind the cards.
  const paths = useMemo(() => {
    const out: { d: string; done: boolean; key: string }[] = [];
    for (const [fromKey, deps] of graph.dependents) {
      const from = byKey.get(fromKey);
      if (!from) continue;
      for (const toKey of deps) {
        const to = byKey.get(toKey);
        if (!to) continue;
        const x1 = from.x + CARD_W;
        const y1 = from.y + CARD_H / 2;
        const x2 = to.x;
        const y2 = to.y + CARD_H / 2;
        const mid = Math.max(24, (x2 - x1) / 2);
        out.push({
          d: `M ${x1} ${y1} C ${x1 + mid} ${y1}, ${x2 - mid} ${y2}, ${x2} ${y2}`,
          done: !!graph.byKey.get(fromKey)?.done,
          key: `${fromKey}->${toKey}`,
        });
      }
    }
    return out;
  }, [graph, byKey]);

  if (placed.length === 0) {
    return (
      <Card as="div">
        <EmptyCopy title="No tasks yet" body="Add one to start the pipeline." />
      </Card>
    );
  }

  return (
    <div className="relative overflow-x-auto pb-2">
      <div className="relative" style={{ width, height, minWidth: width }}>
        <svg
          width={width}
          height={height}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="pipe-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" className="fill-toggle-off" />
            </marker>
            <marker
              id="pipe-arrow-done"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" className="fill-fg1" />
            </marker>
          </defs>
          {paths.map((p) => (
            <path
              key={p.key}
              d={p.d}
              fill="none"
              strokeWidth={p.done ? 2 : 1.5}
              strokeDasharray={p.done ? undefined : "5 4"}
              className={p.done ? "stroke-fg1" : "stroke-toggle-off"}
              markerEnd={`url(#${p.done ? "pipe-arrow-done" : "pipe-arrow"})`}
            />
          ))}
        </svg>

        {placed.map(({ node, x, y }) => (
          <NodeCard
            key={node.key}
            node={node}
            x={x}
            y={y}
            status={statuses.get(node.key) ?? "blocked"}
            ownerName={ownerName}
            canToggle={canToggle(node)}
            busy={busyKey === node.key}
            onToggle={() => onToggle(node)}
            onSelect={() => onSelect(node.key)}
            selected={selectedKey === node.key}
            blockers={(graph.prereqs.get(node.key) ?? [])
              .map((k) => graph.byKey.get(k))
              .filter((n): n is OpsPipelineNode => !!n && !n.done)}
          />
        ))}
      </div>
    </div>
  );
}

function NodeCard({
  node,
  x,
  y,
  status,
  ownerName,
  canToggle,
  busy,
  onToggle,
  onSelect,
  selected,
  blockers,
}: {
  node: OpsPipelineNode;
  x: number;
  y: number;
  status: NodeStatus;
  ownerName: (email: string | null) => string;
  canToggle: boolean;
  busy: boolean;
  onToggle: () => void;
  onSelect: () => void;
  selected: boolean;
  blockers: OpsPipelineNode[];
}) {
  const { label, tone } = STATUS[status];
  const blockedTitle =
    status === "blocked" ? `Waiting on: ${blockers.map((b) => b.title).join(", ")}` : undefined;

  return (
    <div
      className={`absolute flex flex-col rounded-tile border-[1.5px] p-3 ${status === "blocked" ? "bg-paper" : "bg-card"} ${selected ? "border-fg1" : "border-line"}`}
      style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
      title={blockedTitle}
    >
      <div className="flex items-start gap-2.5">
        <Tick
          label={status === "blocked" ? `${node.title}, blocked` : `Mark ${node.title} done`}
          checked={node.done}
          disabled={!canToggle || busy}
          onChange={onToggle}
        />
        <button type="button" onClick={onSelect} aria-expanded={selected} className="min-w-0 flex-1 rounded-inner text-left">
          <span className={`line-clamp-2 text-[15px] font-semibold leading-5 ${node.done ? "text-fg2" : ""}`}>{node.title}</span>
        </button>
      </div>

      <div className="mt-auto space-y-1.5">
        <div className="flex items-center gap-2">
          <StatusPill label={label} tone={tone} />
          <span className="text-[13px] text-fg2">{TRACK_LABEL[node.track] ?? node.track}</span>
        </div>
        <div className="flex items-center justify-between gap-2 text-[13px] text-fg2">
          <span className="truncate">{ownerName(node.owner_email)}</span>
          {node.due_date && <span className="shrink-0">{dayLabel(node.due_date)}</span>}
        </div>
      </div>
    </div>
  );
}
