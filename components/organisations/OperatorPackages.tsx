"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import AppBar, { PageBody, SearchBox } from "@/components/organisations/AppBar";
import DeskDialogs, { type DeskJob } from "@/components/organisations/DeskDialogs";
import PackageAreas from "@/components/organisations/PackageAreas";
import { EmptyCopy, Pill, StatusPill, Toast } from "@/components/organisations/ui";
import { initials } from "@/lib/organisations/calendar";
import type { DeskLearner, DeskPackage, DeskSchool, SoldHours } from "@/lib/organisations/desk";
import { gbp, longDate } from "@/lib/organisations/format";
import { HOURS_STATE_LABEL } from "@/lib/organisations/packages";

const SOLD_COLUMNS = "sm:grid sm:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)_auto] sm:items-center sm:gap-4";

/**
 * Packages for an operator (ADR-109): what the school sells, as a row of
 * tiles, and who has which package with how much left, as one list found
 * from the search box in the top bar. Selling one opens in a box over the
 * page; changing the list, correcting hours or cancelling a package stays
 * with the admins.
 */
export default function OperatorPackages({
  packages,
  sold,
  school,
  learners = [],
}: {
  packages: DeskPackage[];
  sold: SoldHours[];
  /** With the school, a package can be sold from here. */
  school?: DeskSchool;
  learners?: DeskLearner[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [job, setJob] = useState<DeskJob>(null);
  const [done, setDone] = useState<string | null>(null);
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "");
  const shown = needle
    ? sold.filter((s) => s.learner_name.toLowerCase().includes(needle) || (digits.length >= 3 && (s.phone_last_digits ?? "").endsWith(digits.slice(-3))))
    : sold;

  return (
    <>
      <AppBar>
        <SearchBox label="Find a learner" placeholder="Search hours by name or the end of a mobile" value={q} onChange={setQ} />
      </AppBar>
      <PageBody>
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="font-heading text-[28px] leading-tight tracking-[-0.02em]">Packages</h1>
          {school && packages.length ? (
            <div className="ml-auto">
              <Pill small icon="gift" onClick={() => setJob({ kind: "sale" })}>Sell a package</Pill>
            </div>
          ) : null}
        </div>

        <section aria-labelledby="selling-heading">
          <h2 id="selling-heading" className="text-sm font-semibold text-fg2">What we sell</h2>
          {packages.length === 0 ? (
            <div className="mt-2 rounded-card border border-line bg-card">
              <EmptyCopy icon="gift" title="No packages on sale" body="Your school's admin adds the packages you sell." />
            </div>
          ) : (
            <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Packages on sale">
              {packages.map((p) => (
                <li key={p.id} className="rounded-tile border border-line bg-card p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 text-base font-semibold">{p.name}</p>
                    {p.price_pence != null ? <p className="shrink-0 font-heading text-xl leading-none tracking-[-0.02em]">{gbp(p.price_pence)}</p> : null}
                  </div>
                  <p className="mt-1.5 text-sm text-fg2">
                    {[p.hours_label, p.category_label, p.lesson_times_label, p.valid_months ? `valid for ${p.valid_months} months` : null].filter(Boolean).join(", ")}
                  </p>
                  <PackageAreas areas={p.postcode_areas} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="hours-heading" className="mt-8">
          <div className="flex items-baseline gap-3">
            <h2 id="hours-heading" className="text-sm font-semibold text-fg2">Learners&apos; hours</h2>
            {sold.length ? <p className="text-sm text-fg3">{sold.length} sold</p> : null}
          </div>
          <div className="mt-2 overflow-hidden rounded-card border border-line bg-card">
            {shown.length === 0 ? (
              <EmptyCopy
                icon="clock"
                title={sold.length ? "Nobody by that name" : "No hours sold yet"}
                body={sold.length ? "Check the spelling, or search by the last digits of their mobile." : "Hours you sell, here or when holding a lesson, show in this list."}
              />
            ) : (
              <>
                <div aria-hidden className={`hidden px-5 py-3 text-[12.5px] font-semibold text-fg2 ${SOLD_COLUMNS}`}>
                  <span>Learner</span>
                  <span>Hours</span>
                  <span className="w-24 text-right">State</span>
                </div>
                <ul aria-label="Hours sold">
                  {shown.map((s) => (
                    <li key={s.id} className={`space-y-1.5 border-t border-line px-5 py-3 hover:bg-paper sm:space-y-0 ${SOLD_COLUMNS}`}>
                      <div className="flex min-w-0 items-center gap-3">
                        <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-mint-soft text-[13px] font-semibold text-on-tint">
                          {initials(s.learner_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold">{s.learner_name}</p>
                          {s.phone_last_digits ? <p className="text-[12.5px] text-fg3">Mobile ending {s.phone_last_digits}</p> : null}
                        </div>
                      </div>
                      <p className="text-sm text-fg2">
                        {s.name}: {s.hours_left_label} left of {s.hours_total_label}{s.expires_at ? `, use by ${longDate(s.expires_at)}` : ""}
                      </p>
                      <div className="sm:w-24 sm:text-right">
                        <StatusPill label={HOURS_STATE_LABEL[s.state] ?? s.state} tone={s.state === "active" ? "mint" : "grey"} />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      </PageBody>

      {school ? (
        <DeskDialogs
          job={job}
          school={school}
          learners={learners}
          packages={packages}
          onClose={() => setJob(null)}
          onDone={(text) => { setJob(null); setDone(text); router.refresh(); }}
        />
      ) : null}
      {done ? <Toast onDone={() => setDone(null)}>{done}</Toast> : null}
    </>
  );
}
