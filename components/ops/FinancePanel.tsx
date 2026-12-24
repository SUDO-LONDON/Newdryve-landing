"use client";

import { useMemo, useState } from "react";
import { formatPence, type OpsExpense } from "@/lib/ops/types";
import SpendModal from "@/components/ops/SpendModal";
import { dayLabel } from "@/components/ops/format";
import { Card, EmptyCopy, Field, Notice, Pill, Stat, Table, Td, TextButton, useConfirm } from "@/components/organisations/ui";

// Funding + spend section for the dashboard. Server passes the seeded funding
// total and the current expense list; all mutations round-trip to the API and
// update local state so the totals stay live without a full reload.
export default function FinancePanel({
  initialFundingPence,
  initialExpenses,
}: {
  initialFundingPence: number;
  initialExpenses: OpsExpense[];
}) {
  const [fundingPence, setFundingPence] = useState(initialFundingPence);
  const [expenses, setExpenses] = useState<OpsExpense[]>(initialExpenses);
  const [showSpend, setShowSpend] = useState(false);
  const [editingFunding, setEditingFunding] = useState(false);
  const [fundingInput, setFundingInput] = useState(String(initialFundingPence / 100));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingFunding, setSavingFunding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, confirmBox] = useConfirm();

  const spentPence = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount_pence || 0), 0),
    [expenses]
  );
  const remainingPence = fundingPence - spentPence;

  async function saveFunding() {
    if (savingFunding) return;
    const pounds = Number(fundingInput);
    if (!Number.isFinite(pounds) || pounds < 0) {
      setError("Enter a valid funding amount");
      return;
    }
    setError(null);
    setSavingFunding(true);
    try {
      const res = await fetch("/ops/api/finance", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fundingPounds: pounds }),
      });
      const d = await res.json().catch(() => ({}));
      if (typeof d.fundingPence === "number") {
        setFundingPence(d.fundingPence);
        setEditingFunding(false);
      } else {
        setError(d.error ?? "Failed to update funding");
      }
    } finally {
      setSavingFunding(false);
    }
  }

  async function viewReceipt(id: string) {
    setBusyId(id);
    const res = await fetch("/ops/api/expenses/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const d = await res.json();
    setBusyId(null);
    if (d.url) window.open(d.url, "_blank", "noopener,noreferrer");
    else setError(d.error ?? "Could not open receipt");
  }

  async function deleteExpense(id: string) {
    if (!(await ask({ title: "Delete this spend?", body: "Its receipt is deleted too. This cannot be undone.", yes: "Delete", danger: true }))) return;
    setBusyId(id);
    const res = await fetch(`/ops/api/expenses/${id}`, { method: "DELETE" });
    const d = await res.json();
    setBusyId(null);
    if (d.ok) setExpenses((prev) => prev.filter((e) => e.id !== id));
    else setError(d.error ?? "Failed to delete");
  }

  return (
    <section id="finance" className="space-y-5">
      <div className="flex justify-end">
        <Pill small icon="plus" onClick={() => setShowSpend(true)}>
          Add spend
        </Pill>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {editingFunding ? (
          <Card
            as="div"
            radius="tile"
            pad="p-4"
            onKeyDown={(e) => {
              if (e.key === "Escape") setEditingFunding(false);
            }}
          >
            <Field
              label="Total funding (£)"
              type="number"
              min="0"
              step="0.01"
              value={fundingInput}
              onChange={(e) => setFundingInput(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Pill small onClick={saveFunding} busy={savingFunding}>
                {savingFunding ? "Saving…" : "Save"}
              </Pill>
              <Pill small variant="secondary" onClick={() => setEditingFunding(false)} disabled={savingFunding}>
                Cancel
              </Pill>
            </div>
          </Card>
        ) : (
          <div className="relative">
            <Stat value={formatPence(fundingPence)} label="Total funding" />
            <TextButton
              className="absolute bottom-1 right-2"
              onClick={() => {
                setFundingInput(String(fundingPence / 100));
                setEditingFunding(true);
              }}
            >
              Edit
            </TextButton>
          </div>
        )}
        <Stat value={formatPence(spentPence)} label="Spent" />
        <Stat value={formatPence(remainingPence)} label={remainingPence < 0 ? "Over budget" : "Remaining"} tone={remainingPence < 0 ? "red" : "mint"} />
      </div>

      {error && (
        <Notice tone="red" icon="alert">
          {error}
        </Notice>
      )}

      {expenses.length === 0 ? (
        <Card as="div">
          <EmptyCopy icon="card" title="No spend recorded yet" body="Add the first one with its receipt." />
        </Card>
      ) : (
        <Table
          minWidth={680}
          head={[
            { label: "Date" },
            { label: "Description" },
            { label: "Category" },
            { label: "Amount", right: true },
            { label: "", spoken: "Actions" },
          ]}
        >
          {expenses.map((e) => (
            <tr key={e.id}>
              <Td className="whitespace-nowrap text-fg2">{dayLabel(e.spent_on)}</Td>
              <Td className="font-semibold">{e.description}</Td>
              <Td className="text-fg2">{e.category ?? "–"}</Td>
              <Td right className="whitespace-nowrap font-semibold">
                {formatPence(e.amount_pence)}
              </Td>
              <Td>
                <div className="-my-3 flex justify-end">
                  <TextButton onClick={() => viewReceipt(e.id)} disabled={busyId === e.id}>
                    View receipt
                  </TextButton>
                  <TextButton onClick={() => deleteExpense(e.id)} disabled={busyId === e.id} className="text-red-ink">
                    Delete
                  </TextButton>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      {showSpend && (
        <SpendModal
          onClose={() => setShowSpend(false)}
          onDone={(expense) => {
            setExpenses((prev) => [expense, ...prev]);
            setShowSpend(false);
          }}
        />
      )}
      {confirmBox}
    </section>
  );
}
