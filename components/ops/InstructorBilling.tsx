"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { InstructorApplication } from "@/lib/ops/instructors";
import { dayLabel } from "@/components/ops/format";
import { Field, Pill, Stat, StatusPill, Table, Td, TextButton } from "@/components/organisations/ui";

export default function InstructorBilling({ applications }: { applications: InstructorApplication[] }) {
  const active = applications.filter((item) => item.tenants?.subscription_comped_forever || ["active", "trialing"].includes(item.tenants?.subscription_status || "")).length;
  const trials = applications.filter((item) => item.tenants?.subscription_status === "trialing").length;
  const freeForever = applications.filter((item) => item.tenants?.subscription_comped_forever).length;
  const awaiting = applications.filter((item) => item.status === "payment_pending").length;
  const pastDue = applications.filter((item) => item.tenants?.subscription_status === "past_due").length;
  const contractedPence = applications
    .filter((item) => !item.tenants?.subscription_comped_forever && ["active", "trialing"].includes(item.tenants?.subscription_status || ""))
    .reduce((sum, item) => sum + (item.tenants?.subscription_monthly_amount_pence || 0), 0);

  const cards = [
    ["Contracted monthly", money(contractedPence)],
    ["Active memberships", String(active)],
    ["In free trial", String(trials)],
    ["Free forever", String(freeForever)],
    ["Awaiting setup", String(awaiting)],
    ["Past due", String(pastDue)],
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map(([label, value]) => (
          <Stat key={label} label={label} value={value} />
        ))}
      </div>

      <Table
        minWidth={1240}
        head={["Instructor", "Status", "Monthly", "Last paid", "Paid on", "Trial", "Renews", "Payouts", "Listing"].map((label) => ({ label }))}
      >
        {applications.map((application) => (
          <BillingRow key={application.id} application={application} />
        ))}
      </Table>
    </div>
  );
}

function BillingRow({ application }: { application: InstructorApplication }) {
  const router = useRouter();
  const tenant = application.tenants;
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(((tenant?.subscription_monthly_amount_pence || 2900) / 100).toFixed(2));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const comped = Boolean(tenant?.subscription_comped_forever);
  const name = application.profiles?.display_name || "Unnamed instructor";
  const trial = useMemo(() => {
    if (tenant?.subscription_comped_forever) {
      const granted = tenant.subscription_comped_at ? `, granted ${dayLabel(tenant.subscription_comped_at)}` : "";
      const by = tenant.subscription_comped_by_email ? ` by ${tenant.subscription_comped_by_email}` : "";
      return `Free forever${granted}${by}`;
    }
    if (!tenant?.subscription_trial_months) return "None";
    const end = tenant.subscription_trial_ends_at ? `, ends ${dayLabel(tenant.subscription_trial_ends_at)}` : ", not started";
    const source = tenant.subscription_trial_source ? ` (${tenant.subscription_trial_source.replaceAll("_", " ")})` : "";
    return `${tenant.subscription_trial_months} month${tenant.subscription_trial_months === 1 ? "" : "s"}${source}${end}`;
  }, [tenant]);

  async function saveAmount() {
    const pence = Math.round(Number(amount) * 100);
    if (!Number.isFinite(pence) || pence < 100 || pence > 100000) {
      setError("Enter an amount from £1 to £1,000.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/ops/api/instructors/${application.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "update_billing", monthly_amount_pence: pence }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Could not update the monthly amount.");
      setEditing(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the monthly amount.");
    } finally {
      setBusy(false);
    }
  }

  async function grantFreeForever() {
    const warning = tenant?.subscription_status === "active" || tenant?.subscription_status === "trialing"
      ? "Grant this instructor free membership forever? Their current Stripe membership will be cancelled immediately and they will not be charged again."
      : "Grant this instructor free membership forever? They will get immediate access without entering a card and will never be charged the Newdryve membership fee.";
    if (!window.confirm(warning)) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/ops/api/instructors/${application.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "grant_free_forever" }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Could not grant free-forever membership.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not grant free-forever membership.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <Td>
        <p className="font-semibold">{name}</p>
        <p className="text-sm text-fg2">{application.profiles?.email || "No email"}</p>
        {error ? (
          <p role="alert" className="mt-1 max-w-52 text-sm text-red-ink">
            {error}
          </p>
        ) : null}
      </Td>
      <Td>
        <BillingPill status={tenant?.subscription_status || "none"} awaiting={application.status === "payment_pending"} freeForever={comped} />
      </Td>
      <Td>
        {comped ? (
          "Free forever"
        ) : editing ? (
          <div className="flex w-64 flex-wrap gap-2">
            <Field
              compact
              label={`Monthly amount for ${name} (£)`}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              type="number"
              min="1"
              max="1000"
              step="0.01"
              className="w-full"
            />
            <Pill small onClick={saveAmount} busy={busy}>
              {busy ? "Saving…" : "Save"}
            </Pill>
            <Pill small variant="secondary" disabled={busy} onClick={() => setEditing(false)}>
              Cancel
            </Pill>
          </div>
        ) : (
          <div className="-ml-2 -mt-3 flex flex-col items-start">
            <TextButton onClick={() => setEditing(true)} aria-label={`Change ${name}'s monthly amount, ${money(tenant?.subscription_monthly_amount_pence || 0)}`}>
              {money(tenant?.subscription_monthly_amount_pence || 0)}
            </TextButton>
            <TextButton disabled={busy} onClick={grantFreeForever} className="whitespace-nowrap">
              {busy ? "Updating…" : "Grant free forever"}
            </TextButton>
          </div>
        )}
      </Td>
      <Td className="text-fg2">{tenant?.subscription_last_amount_paid_pence == null ? "–" : money(tenant.subscription_last_amount_paid_pence)}</Td>
      <Td className="whitespace-nowrap text-fg2">{date(tenant?.subscription_last_paid_at)}</Td>
      <Td className="max-w-64 text-fg2">
        <p>{trial}</p>
        {tenant?.subscription_trial_note ? <p className="mt-1 text-sm">{tenant.subscription_trial_note}</p> : null}
      </Td>
      <Td className="whitespace-nowrap text-fg2">{comped ? "Never" : date(tenant?.subscription_current_period_end)}</Td>
      <Td className="text-fg2">{tenant?.connect_status === "onboarded" ? "Ready" : "Not connected"}</Td>
      <Td className="text-fg2">{application.is_listed ? "Listed" : application.listing_approved ? "Approved, waiting" : "Not approved"}</Td>
    </tr>
  );
}

function BillingPill({ status, awaiting, freeForever }: { status: string; awaiting: boolean; freeForever: boolean }) {
  const words = status === "none" ? "No membership" : status.replaceAll("_", " ");
  const label = freeForever ? "Free forever" : awaiting && status === "none" ? "Awaiting setup" : words.charAt(0).toUpperCase() + words.slice(1);
  const tone = freeForever || status === "active" || status === "trialing" ? "mint" : status === "past_due" || status === "unpaid" ? "red" : "amber";
  return <StatusPill label={label} tone={tone} />;
}

function money(pence: number): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);
}

function date(value: string | null | undefined): string {
  return value ? dayLabel(value) : "–";
}
