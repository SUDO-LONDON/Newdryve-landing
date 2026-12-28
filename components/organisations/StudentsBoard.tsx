"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppBar, { PageBody, SearchBox } from "@/components/organisations/AppBar";
import { Waiting } from "@/components/organisations/DeskBoard";
import DeskDialogs, { type DeskJob } from "@/components/organisations/DeskDialogs";
import { EmptyCopy, Notice, Pill, StatusPill, Toast } from "@/components/organisations/ui";
import { call, errorMessage } from "@/lib/organisations/call";
import { initials } from "@/lib/organisations/calendar";
import {
  nationalMobile,
  type DeskHold,
  type DeskLearner,
  type DeskLearnersResponse,
  type DeskPackage,
  type DeskSchool,
} from "@/lib/organisations/desk";
import { learnerHref } from "@/lib/organisations/learner-record";

const COLUMNS = "sm:grid sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)_auto] sm:items-center sm:gap-4";

/**
 * Students (ADR-109): the school's learners as one list, found from the
 * search box in the top bar, each opening their full record (ADR-136), with their next lesson, what is held for
 * them and the hours they have left. Booking a lesson, adding a learner and
 * selling a package each open in a box over the list. Below, every time held
 * at the school that waits for its caller.
 */
export default function StudentsBoard({
  school,
  learners,
  packages,
  holds,
}: {
  school: DeskSchool;
  learners: DeskLearner[];
  packages: DeskPackage[];
  holds: DeskHold[];
}) {
  const router = useRouter();
  const [job, setJob] = useState<DeskJob>(null);
  const [done, setDone] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<DeskLearner[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searching = q.trim().length >= 2;

  // A search a moment after typing stops; nothing typed is the school's list.
  useEffect(() => {
    if (!searching) return;
    let gone = false;
    const timer = window.setTimeout(() => {
      call<DeskLearnersResponse>(`/organisations/api/desk/learners?q=${encodeURIComponent(q.trim())}`)
        .then((data) => { if (!gone) { setFound(data.items ?? []); setError(null); } })
        .catch((e) => { if (!gone) setError(errorMessage(e)); });
    }, 300);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [q, searching]);

  const list = searching ? found ?? [] : learners;

  return (
    <>
      <AppBar>
        <SearchBox label="Find a learner" placeholder="Search by name or mobile" value={q} onChange={(value) => { setQ(value); setFound(null); }} />
      </AppBar>
      <PageBody>
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="font-heading text-[28px] leading-tight tracking-[-0.02em]">Students</h1>
          {!searching && learners.length ? <p className="text-sm text-fg2">{learners.length} recent</p> : null}
          <div className="ml-auto flex flex-wrap gap-2">
            <Pill small icon="plus" onClick={() => setJob({ kind: "learner" })}>Add a learner</Pill>
            <Pill small variant="secondary" icon="calendar" onClick={() => setJob({ kind: "lesson" })}>Book a lesson</Pill>
            <Pill small variant="secondary" icon="gift" onClick={() => setJob({ kind: "sale" })}>Sell a package</Pill>
          </div>
        </div>

        {error ? <Notice tone="red" icon="alert" className="mb-4">{error}</Notice> : null}

        <section aria-labelledby="learners-heading" className="overflow-hidden rounded-card border border-line bg-card">
          <h2 id="learners-heading" className="sr-only">Learners</h2>
          {searching && found === null && !error ? (
            <p className="px-5 py-6 text-sm text-fg2" role="status">Searching…</p>
          ) : list.length === 0 ? (
            <EmptyCopy
              icon="users"
              title={searching ? "Nobody by that name or mobile" : "No learners yet"}
              body={searching ? "Check the spelling, or add them as a new learner." : "Learners appear here once you add them, hold a lesson for them or sell them a package."}
            />
          ) : (
            <>
              <div aria-hidden className={`hidden px-5 py-3 text-[12.5px] font-semibold text-fg2 ${COLUMNS}`}>
                <span>Name</span>
                <span>Mobile</span>
                <span>Lessons and hours</span>
                <span className="w-[212px]" />
              </div>
              <ul aria-label={searching ? "Learners found" : "Your learners"}>
                {list.map((l) => (
                  <li key={l.key} className={`space-y-2 border-t border-line px-5 py-3 hover:bg-paper sm:space-y-0 ${COLUMNS}`}>
                    <Link href={learnerHref(l.key)} className="group flex min-h-11 min-w-0 items-center gap-3 rounded-inner">
                      <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-mint-soft text-[13px] font-semibold text-on-tint">
                        {initials(l.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold underline-offset-4 group-hover:underline">{l.name}</p>
                        {!l.has_account ? <p className="text-[12.5px] text-fg3">No app account yet</p> : null}
                      </div>
                    </Link>
                    <p className="text-sm text-fg2">
                      {l.phone_e164 ? nationalMobile(l.phone_e164) : l.phone_last_digits ? `Mobile ending ${l.phone_last_digits}` : "No mobile"}
                      {l.pickup_postcode ? `, ${l.pickup_postcode}` : ""}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {l.upcoming[0] ? <StatusPill label={`Next: ${l.upcoming[0].when_label} with ${l.upcoming[0].instructor_first_name}`} tone="mint" /> : null}
                      {l.waiting_to_confirm.map((w) => <StatusPill key={w.hold_id} label={`Held: ${w.when_label}`} tone="amber" />)}
                      {l.hours.map((h, i) => <StatusPill key={`${h.name}-${i}`} label={`${h.name}: ${h.hours_left_label} left`} tone="grey" />)}
                      {!l.upcoming[0] && !l.waiting_to_confirm.length && !l.hours.length ? <span className="text-sm text-fg3">Nothing booked</span> : null}
                    </div>
                    {l.phone_e164 ? (
                      <div className="flex gap-2 sm:w-[212px] sm:justify-end">
                        <Pill
                          small
                          variant="secondary"
                          className="whitespace-nowrap"
                          aria-label={`Book a lesson for ${l.name}`}
                          onClick={() => setJob({ kind: "lesson", prefill: { name: l.name, mobile: nationalMobile(l.phone_e164), postcode: l.pickup_postcode, transmission: l.transmission } })}
                        >
                          Book
                        </Pill>
                        <Pill
                          small
                          variant="secondary"
                          className="whitespace-nowrap"
                          aria-label={`Sell ${l.name} a package`}
                          onClick={() => setJob({ kind: "sale", prefill: { name: l.name, mobile: nationalMobile(l.phone_e164) } })}
                        >
                          Sell hours
                        </Pill>
                      </div>
                    ) : (
                      <span className="sm:w-[212px]" />
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <div className="mt-6">
          <Waiting holds={holds} onChange={() => router.refresh()} />
        </div>
      </PageBody>

      <DeskDialogs
        job={job}
        school={school}
        learners={learners}
        packages={packages}
        onClose={() => setJob(null)}
        onDone={(text) => { setJob(null); setDone(text); router.refresh(); }}
      />
      {done ? <Toast onDone={() => setDone(null)}>{done}</Toast> : null}
    </>
  );
}
