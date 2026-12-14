"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { longDate } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import type { OrgRef, PassRate, PublicPassRate } from "@/lib/organisations/types";
import { Card, Notice, Toggle } from "@/components/organisations/ui";

/** "62% · 34 passes from 55 tests since 9 December 2025". */
export function passRateText(rate: PassRate): string {
  return `${rate.pass_rate}% · ${rate.passes} ${rate.passes === 1 ? "pass" : "passes"} from ${rate.tests} tests since ${longDate(rate.since)}`;
}

/**
 * The school's "Show our pass rate" switch (Newdryve issues 781 §3 and 902): one
 * combined rate from every result filed with the school in the last 12
 * months, shown on its listing only when switched on and only with enough
 * results. No instructor at a school has a public rate of their own.
 * Schools from an API without `public_pass_rate` get no card.
 */
export default function PassRateSettings({ organisations }: { organisations: Array<OrgRef & { public_pass_rate?: PublicPassRate }> }) {
  const schools = organisations.filter((o): o is OrgRef & { public_pass_rate: PublicPassRate } => Boolean(o.public_pass_rate));
  if (!schools.length) return null;
  const multi = organisations.length > 1;
  return (
    <div className="mb-6 space-y-3">
      {schools.map((school) => (
        <PassRateCard key={school.id} school={school} showName={multi} />
      ))}
    </div>
  );
}

function PassRateCard({ school, showName }: { school: OrgRef & { public_pass_rate: PublicPassRate }; showName: boolean }) {
  const router = useRouter();
  const settings = school.public_pass_rate;
  const [on, setOn] = useState(settings.show_pass_rate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rate = settings.rate;
  const title = `Show our pass rate${showName ? ` (${school.name})` : ""}`;

  async function change(next: boolean) {
    if (busy || next === on) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/organisations/api/test-results/public", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ show_pass_rate: next, organisation_id: school.id }),
      });
      const body = await readJson(response);
      if (!response.ok) {
        setError(apiError(body, response.status, "Could not change this.").message);
        return;
      }
      setOn(next);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card aria-label={title}>
      <Toggle
        label={title}
        hint={
          <>
            One rate for the whole school on your Newdryve listing, from the tests filed with your school in the last{" "}
            {settings.window_months} months. It names no learner and shows no result.
          </>
        }
        checked={on}
        onChange={(next) => void change(next)}
        busy={busy}
      />

      <Card as="div" tone="grey" radius="tile" pad="px-4 py-3" className="mt-4 text-[15px] leading-[21px]">
        {rate ? (
          <p>
            <span className="font-semibold">{on ? "Your listing shows: " : "Your listing would show: "}</span>
            {passRateText(rate)}
          </p>
        ) : (
          <p className="text-fg2">
            {on ? "Switched on. " : ""}
            Your listing shows a pass rate once your school has {settings.min_results} test results in the last{" "}
            {settings.window_months} months. Until then it shows none.
          </p>
        )}
      </Card>

      {error ? (
        <Notice tone="red" icon="alert" className="mt-3">
          {error}
        </Notice>
      ) : null}
    </Card>
  );
}
