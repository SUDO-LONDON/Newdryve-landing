"use client";

import { useState } from "react";
import { Card, CardHeader, KV, Notice, Pill, StatusPill } from "@/components/organisations/ui";
import { errorMessage } from "@/lib/organisations/call";
import { day, gbp } from "@/lib/organisations/format";
import { requestJson } from "@/lib/organisations/http";
import { PAYOUT_STATUS, type SchoolMoney } from "@/lib/organisations/payments";

const FAILED = "Stripe could not be opened. Please try again.";

/** What Stripe holds for the school and has paid to its bank, for its admin. Null when it could not be read. */
export default function SchoolMoneyCard({ money }: { money: SchoolMoney | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (money && !money.connected) return null;

  async function openStripe() {
    setBusy(true);
    setError(null);
    try {
      const { url } = await requestJson<{ url?: string }>(
        "/organisations/api/payments/dashboard-link",
        { method: "POST", headers: { "content-type": "application/json" }, body: "{}" },
        FAILED
      );
      if (!url) throw new Error(FAILED);
      window.location.assign(url);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Card aria-labelledby="money-heading">
      <CardHeader
        id="money-heading"
        title="Money to your bank"
        action={
          <Pill variant="secondary" small busy={busy} disabled={busy} onClick={() => void openStripe()}>
            Open Stripe
          </Pill>
        }
      />
      <p className="mt-1 text-sm leading-5 text-fg2">After Stripe&apos;s fees. Stripe holds each payment for a few days, then pays it to your bank.</p>
      {money ? (
        <>
          <div className="mt-3">
            <KV first label="Held by Stripe" value={gbp(money.pending_pence)} />
            {money.coming.map((c) => (
              <KV key={c.date} label={`Can be paid out from ${day(c.date)}`} value={gbp(c.amount_pence)} />
            ))}
            <KV label="Ready for your next payout" value={gbp(money.available_pence)} />
          </div>
          <h3 className="mt-5 text-base font-semibold leading-[21px]">Payouts</h3>
          {money.payouts.length ? (
            <ul className="mt-2 space-y-2">
              {money.payouts.map((p) => {
                const status = PAYOUT_STATUS[p.status] ?? { label: p.status, tone: "grey" as const };
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[15px] leading-[22px]">
                    <span>
                      <span className="font-semibold">{gbp(p.amount_pence)}</span> <span className="text-fg2">{day(p.arrival_date)} {p.arrival_date.slice(0, 4)}</span>
                    </span>
                    <StatusPill label={status.label} tone={status.tone} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-[15px] leading-[22px] text-fg2">None yet. A first payout can take a week or two.</p>
          )}
        </>
      ) : (
        <Notice tone="red" icon="alert" className="mt-3" title="Your payouts could not be loaded">
          <p>Your money is safe with Stripe. Reload the page in a minute to try again.</p>
        </Notice>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-red-ink">{error}</p> : null}
    </Card>
  );
}
