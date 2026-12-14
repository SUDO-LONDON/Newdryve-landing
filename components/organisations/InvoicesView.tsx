"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import InvoicesHeldNotice from "@/components/organisations/InvoicesHeldNotice";
import { invoiceHoldReason } from "@/lib/organisations/fees";
import type { BillingResponse, Invoice } from "@/lib/organisations/types";
import { addDays, day, gbp, londonToday, mondayOf, shortDate } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import { Card, CardHeader, Checkbox, EmptyCopy, Notice, Pill, PillLink, Select, StatusPill, type StatusTone } from "@/components/organisations/ui";

/**
 * Weekly invoices each school raises against its instructors. Raised every
 * Monday automatically; the button here does the same for a finished week
 * that has not been raised yet. Paid is marked by hand when the bank transfer
 * arrives — Newdryve never sees the money.
 */
const HELD_MESSAGE = "Invoices are on hold until you add your bank details in Settings. Add them, then raise this week again.";

export default function InvoicesView({ initial, billing }: { initial: Invoice[]; billing: BillingResponse }) {
  const [invoices, setInvoices] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sendNow, setSendNow] = useState(true);
  const lastWeek = addDays(mondayOf(londonToday()), -7);
  const [week, setWeek] = useState(lastWeek);
  const orgs = billing.organisations;
  const [orgId, setOrgId] = useState(orgs[0]?.id ?? "");
  const billingOn = orgs.filter((o) => o.billing.fee_mode !== "off");
  // Schools whose invoices are held for want of bank details (ADR-060).
  const held = new Set(orgs.filter((o) => invoiceHoldReason(o)).map((o) => o.id));
  const selectedHeld = held.has(orgId);
  const today = londonToday();

  const weeks = useMemo(() => {
    const groups = new Map<string, Invoice[]>();
    for (const invoice of invoices) {
      const list = groups.get(invoice.period_start) ?? [];
      list.push(invoice);
      groups.set(invoice.period_start, list);
    }
    return [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [invoices]);

  async function call(path: string, body: unknown, key: string) {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = (await readJson(res)) as Record<string, unknown> | null;
      if (!res.ok) {
        const info = apiError(json, res.status, "Something went wrong.");
        throw new Error(info.code === "bank_details_missing" ? HELD_MESSAGE : info.message);
      }
      return json ?? {};
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function generate() {
    const result = await call("/organisations/api/invoices/generate", { week, send: sendNow, organisation_id: orgs.length > 1 ? orgId : undefined }, "generate");
    if (!result) return;
    const items = (result.items ?? []) as Invoice[];
    setInvoices((all) => [...items, ...all.filter((i) => !items.some((n) => n.id === i.id))]);
    setNotice(
      items.length
        ? `${items.length} invoice${items.length === 1 ? "" : "s"} for ${day(week)} to ${day(addDays(week, 6))}${sendNow ? `, ${result.emailed} emailed` : ""}.`
        : "Nothing to invoice for that week: no lessons to bill."
    );
  }

  async function setStatus(invoice: Invoice, status: Invoice["status"]) {
    if (status === "void" && !window.confirm(`Void invoice ${invoice.number}? It will no longer be owed.`)) return;
    const result = await call(`/organisations/api/invoices/${invoice.id}/status`, { status }, `status-${invoice.id}`);
    if (result?.invoice) {
      setInvoices((all) => all.map((i) => (i.id === invoice.id ? (result.invoice as Invoice) : i)));
      // Void is not one-way: the API accepts "issued" on a void invoice (issue 499).
      if (invoice.status === "void" && status === "issued") {
        setNotice(`Invoice ${invoice.number} restored. ${invoice.terms.instructor_name} owes it again.`);
      }
    }
  }

  async function send(invoice: Invoice) {
    const result = await call(`/organisations/api/invoices/${invoice.id}/send`, {}, `send-${invoice.id}`);
    if (result) {
      setInvoices((all) => all.map((i) => (i.id === invoice.id ? { ...i, emailed_at: new Date().toISOString() } : i)));
      setNotice(`Invoice ${invoice.number} emailed to ${invoice.terms.instructor_name}.`);
    }
  }

  return (
    <div>
      {held.size ? (
        <div className="mb-4 space-y-3">
          {orgs
            .filter((o) => held.has(o.id))
            .map((o) => (
              <InvoicesHeldNotice key={o.id} organisationId={o.id} schoolName={orgs.length > 1 ? o.name : undefined} />
            ))}
        </div>
      ) : null}
      {billingOn.length === 0 ? (
        <Notice tone="amber" icon="info" title="Invoices are off">
          <p>
            Newdryve sets what your instructors pay you when you join. Once those terms are set, invoices are raised every
            Monday for the week before and emailed to each instructor. Add your bank details in{" "}
            <Link href="/organisations/settings" className="font-semibold underline underline-offset-4">
              Settings
            </Link>{" "}
            so they can pay you.
          </p>
        </Notice>
      ) : (
        <Card aria-labelledby="raise-title">
          <CardHeader id="raise-title" title="Raise invoices now" />
          <p className="mt-1 text-[15px] leading-[22px] text-fg2">
            Invoices go out automatically every Monday morning. Use this for a finished week that has not been invoiced yet.
          </p>
          <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-3">
            {orgs.length > 1 ? (
              <Select label="School" value={orgId} onChange={(e) => setOrgId(e.target.value)} className="w-full sm:w-64">
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            ) : null}
            <Select label="Week" value={week} onChange={(e) => setWeek(e.target.value)} className="w-full sm:w-64">
              {Array.from({ length: 8 }, (_, i) => addDays(lastWeek, -7 * i)).map((w) => (
                <option key={w} value={w}>
                  {day(w)} to {day(addDays(w, 6))}
                </option>
              ))}
            </Select>
            <Checkbox label="Email them to instructors" checked={sendNow} onChange={(e) => setSendNow(e.target.checked)} className="sm:min-h-[52px] sm:items-center" />
            <Pill
              onClick={() => void generate()}
              busy={busy === "generate"}
              disabled={busy === "generate" || selectedHeld}
              aria-describedby={selectedHeld ? "raise-held" : undefined}
            >
              {busy === "generate" ? "Raising…" : "Raise invoices"}
            </Pill>
          </div>
          {selectedHeld ? (
            <div id="raise-held" className="mt-4">
              <Notice tone="amber" icon="alert">
                On hold: add your bank details in{" "}
                <Link href={`/organisations/settings#bank-${orgId}`} className="font-semibold underline underline-offset-4">
                  Settings
                </Link>{" "}
                before raising invoices. Weeks missed while on hold can be raised here afterwards.
              </Notice>
            </div>
          ) : null}
        </Card>
      )}

      {error ? (
        <Notice tone="red" icon="alert" className="mt-4">
          {error}
        </Notice>
      ) : null}
      {notice ? (
        <Notice tone="mint" icon="check" role="status" className="mt-4">
          {notice}
        </Notice>
      ) : null}

      {weeks.length === 0 ? (
        <Card as="div" className="mt-6">
          <EmptyCopy icon="doc" title="No invoices in the last 12 weeks" />
        </Card>
      ) : (
        weeks.map(([weekStart, items]) => {
          const owed = items.filter((i) => i.status === "issued").reduce((n, i) => n + i.amount_pence, 0);
          const total = items.filter((i) => i.status !== "void").reduce((n, i) => n + i.amount_pence, 0);
          return (
            <section key={weekStart} className="mt-8" aria-label={`Week of ${day(weekStart)}`}>
              <CardHeader
                title={`${day(weekStart)} to ${day(addDays(weekStart, 6))}`}
                note={`${gbp(total)} invoiced${owed ? ` · ${gbp(owed)} unpaid` : " · all paid"}`}
              />
              <Card as="div" pad="px-5 py-1" className="mt-3">
                <ul className="divide-y-[1.5px] divide-line">
                  {items.map((invoice) => {
                    const overdue = invoice.status === "issued" && invoice.due_on < today;
                    const pill: [string, StatusTone] =
                      invoice.status === "paid"
                        ? ["Paid", "mint"]
                        : invoice.status === "void"
                          ? ["Void", "grey"]
                          : overdue
                            ? ["Overdue", "red"]
                            : ["Unpaid", "amber"];
                    return (
                      <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <p className="text-base font-semibold leading-[21px]">
                              {invoice.terms.instructor_name} <span className="font-bold">{gbp(invoice.amount_pence)}</span>
                            </p>
                            <StatusPill label={pill[0]} tone={pill[1]} />
                          </div>
                          <p className="text-sm leading-5 text-fg2">
                            {invoice.number} · due {shortDate(invoice.due_on)} ·{" "}
                            {invoice.emailed_at ? `emailed ${shortDate(invoice.emailed_at)}` : "not emailed yet"}
                            {invoice.paid_at && invoice.status === "paid" ? ` · paid ${shortDate(invoice.paid_at)}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <PillLink href={`/organisations/invoices/${invoice.id}`} variant="secondary" small>
                            View
                          </PillLink>
                          {invoice.status === "issued" ? (
                            <Pill variant="mint" small onClick={() => void setStatus(invoice, "paid")} disabled={busy !== null}>
                              Mark paid
                            </Pill>
                          ) : invoice.status === "paid" ? (
                            <Pill variant="secondary" small onClick={() => void setStatus(invoice, "issued")} disabled={busy !== null}>
                              Mark unpaid
                            </Pill>
                          ) : invoice.status === "void" ? (
                            <Pill variant="secondary" small onClick={() => void setStatus(invoice, "issued")} disabled={busy !== null}>
                              {busy === `status-${invoice.id}` ? "Restoring…" : "Restore"}
                            </Pill>
                          ) : null}
                          {invoice.status !== "void" ? (
                            <Pill variant="secondary" small onClick={() => void send(invoice)} disabled={busy !== null}>
                              {busy === `send-${invoice.id}` ? "Sending…" : invoice.emailed_at ? "Resend" : "Send"}
                            </Pill>
                          ) : null}
                          {invoice.status === "issued" ? (
                            <Pill variant="danger" small onClick={() => void setStatus(invoice, "void")} disabled={busy !== null}>
                              Void
                            </Pill>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </section>
          );
        })
      )}
    </div>
  );
}
