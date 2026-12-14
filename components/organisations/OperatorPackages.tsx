"use client";

import { useState } from "react";
import { Card, CardHeader, EmptyCopy, Field, Row, StatusPill } from "@/components/organisations/ui";
import type { DeskPackage, SoldHours } from "@/lib/organisations/desk";
import { gbp, longDate } from "@/lib/organisations/format";
import { HOURS_STATE_LABEL } from "@/lib/organisations/packages";

/**
 * Packages for an operator (ADR-109), read only: what the school sells, and
 * who has which package with how much left. Selling is on Students; changing
 * the list, correcting hours or cancelling a package stays with the admins.
 */
export default function OperatorPackages({ packages, sold }: { packages: DeskPackage[]; sold: SoldHours[] }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "");
  const shown = needle
    ? sold.filter((s) => s.learner_name.toLowerCase().includes(needle) || (digits.length >= 3 && (s.phone_last_digits ?? "").endsWith(digits.slice(-3))))
    : sold;

  return (
    <div className="space-y-6">
      <Card aria-labelledby="selling-heading">
        <CardHeader id="selling-heading" title="What we sell" note={packages.length ? `${packages.length} on sale` : undefined} />
        {packages.length === 0 ? (
          <EmptyCopy icon="gift" title="No packages on sale" body="Your school's admin adds the packages you sell." />
        ) : (
          <ul className="mt-2" aria-label="Packages on sale">
            {packages.map((p, index) => (
              <li key={p.id}>
                <Row
                  first={index === 0}
                  title={p.name}
                  sub={[p.hours_label, p.category_label, p.lesson_times_label, p.valid_months ? `valid for ${p.valid_months} months` : null].filter(Boolean).join(", ")}
                  right={p.price_pence != null ? <span className="text-base font-semibold">{gbp(p.price_pence)}</span> : null}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card aria-labelledby="hours-heading">
        <CardHeader id="hours-heading" title="Learners' hours" note={sold.length ? `${sold.length} sold` : undefined} />
        {sold.length ? (
          <div className="mt-4 max-w-md">
            <Field label="Find a learner" type="search" placeholder="Name or last digits of their mobile" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          </div>
        ) : null}
        {shown.length === 0 ? (
          <EmptyCopy
            icon="clock"
            title={sold.length ? "Nobody by that name" : "No hours sold yet"}
            body={sold.length ? "Check the spelling, or search by the last digits of their mobile." : "Hours sold on Students, or when holding a lesson, show here."}
          />
        ) : (
          <ul className="mt-2" aria-label="Hours sold">
            {shown.map((s, index) => (
              <li key={s.id}>
                <Row
                  first={index === 0}
                  title={s.learner_name}
                  sub={`${s.name}: ${s.hours_left_label} left of ${s.hours_total_label}${s.expires_at ? `, use by ${longDate(s.expires_at)}` : ""}${s.phone_last_digits ? `. Mobile ending ${s.phone_last_digits}` : ""}`}
                  right={<StatusPill label={HOURS_STATE_LABEL[s.state] ?? s.state} tone={s.state === "active" ? "mint" : "grey"} />}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
