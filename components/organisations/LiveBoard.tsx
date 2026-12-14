"use client";

/**
 * What every instructor is doing right now, and when they are next free.
 *
 * Every status is read from something the app has already told Newdryve, so
 * it is only as fresh as the instructor's last sync: a lesson started with no
 * signal shows as "Lesson due" until the phone reconnects. The page says when
 * it last updated rather than implying it is live to the second.
 */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LiveInstructor, LiveResponse, LiveStatusCode } from "@/lib/organisations/types";
import { time } from "@/lib/organisations/format";
import { readableLive } from "@/lib/organisations/live";
import { Card, EmptyCopy, Icon, Notice, PillLink, Stat, StatusPill, type StatusTone } from "@/components/organisations/ui";

const POLL_MS = 30_000;

const TONE: Record<LiveStatusCode, StatusTone> = {
  in_lesson: "forest",
  wrapping_up: "mint",
  taking_payment: "mint",
  checking_in: "mint",
  payment_issue: "red",
  running_late: "amber",
  lesson_due: "amber",
  busy: "grey",
  free: "mint",
  clocked_out: "grey",
  off: "grey",
};

const GROUPS: Array<{ label: string; codes: LiveStatusCode[] }> = [
  { label: "With a learner", codes: ["in_lesson", "wrapping_up", "taking_payment", "checking_in"] },
  { label: "Free now", codes: ["free"] },
  { label: "Need a look", codes: ["running_late", "lesson_due", "payment_issue"] },
];

export default function LiveBoard({ initial, organisationId }: { initial: LiveResponse; organisationId?: string }) {
  // Worded once here, so a sick day reads "Off sick" in the status line and
  // the timeline alike, on the first render and every refresh.
  const [data, setData] = useState(() => readableLive(initial));
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.parse(initial.generated_at));

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/organisations/api/live${organisationId ? `?organisation_id=${organisationId}` : ""}`, { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not refresh.");
      setData(readableLive(body as LiveResponse));
      setNow(Date.parse((body as LiveResponse).generated_at));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not refresh.");
    }
  }, [organisationId]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const counts = useMemo(
    () => GROUPS.map((g) => ({ ...g, count: data.instructors.filter((i) => g.codes.includes(i.status.code)).length })),
    [data]
  );

  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        {counts.map((g) => (
          <Stat key={g.label} label={g.label} value={String(g.count)} />
        ))}
      </div>

      {error ? (
        <Notice tone="red" icon="alert" className="mt-4">
          <p>{error} Showing the last update.</p>
        </Notice>
      ) : null}
      <p className="mt-4 text-sm leading-5 text-fg2" role="status">
        Updated {time(data.generated_at)}. Refreshes every 30 seconds. Statuses come from each instructor&rsquo;s app and
        update when their phone syncs.
      </p>

      {data.instructors.length === 0 ? (
        <Card className="mt-6">
          <EmptyCopy icon="users" title="No instructors are linked to your organisation yet" />
        </Card>
      ) : (
        <ul className="mt-4 grid gap-3 lg:grid-cols-2">
          {data.instructors.map((instructor) => (
            <InstructorCard key={instructor.instructor_id} instructor={instructor} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
}

function InstructorCard({ instructor, now }: { instructor: LiveInstructor; now: number }) {
  const { status } = instructor;
  const freeText = status.free_until
    ? `Free until ${time(status.free_until)}`
    : status.free_from
      ? `Next free ${time(status.free_from)}`
      : status.free_windows.length === 0 && status.working_windows.length
        ? "No free time left today"
        : null;
  const waiting = requestsWaiting(instructor.pending_requests, now);

  return (
    <Card as="li">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 truncate text-base font-semibold">{instructor.name}</p>
        <StatusPill label={status.label} tone={TONE[status.code]} className="shrink-0" />
      </div>

      {status.detail ? <p className="mt-3 text-[15px] leading-[21px]">{status.detail}</p> : null}
      {freeText ? <p className="mt-1 text-[15px] font-semibold leading-[21px]">{freeText}</p> : null}

      <DayTimeline instructor={instructor} now={now} />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm leading-5 text-fg2">
          {instructor.lessons_today.length} lesson{instructor.lessons_today.length === 1 ? "" : "s"} today
          {status.free_windows.length ? `. Free ${status.free_windows.map((w) => `${time(w.from)} to ${time(w.to)}`).join(", ")}` : ""}
        </p>
        {instructor.phone ? (
          <PillLink href={`tel:${instructor.phone}`} variant="secondary" small icon="phone">
            Call
          </PillLink>
        ) : null}
      </div>

      {waiting || instructor.assistant?.linked ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {waiting ? (
            <Link href="/organisations/requests" className="inline-flex min-h-11 items-center font-semibold text-fg1 underline underline-offset-4">
              {waiting}
            </Link>
          ) : null}
          {instructor.assistant?.linked ? (
            <span className="inline-flex items-center gap-2 text-fg2">
              <span title="Keeps their Newdryve diary from WhatsApp" className="inline-flex">
                <StatusPill label="WhatsApp" tone="mint" />
              </span>
              {instructor.assistant.diary_confirmed_at
                ? `Diary checked ${time(instructor.assistant.diary_confirmed_at)}`
                : "Diary not checked today"}
            </span>
          ) : null}
        </div>
      ) : null}

      {instructor.lessons_today.length ? (
        <details className="group mt-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
            Today&rsquo;s lessons
            <Icon name="down" size={18} className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="divide-y-[1.5px] divide-line rounded-tile border-[1.5px] border-line">
            {instructor.lessons_today.map((lesson) => {
              const word = lessonStatus(lesson, now);
              return (
                <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 text-[15px] leading-[21px]">
                  <span>
                    {time(lesson.starts_at)} to {time(lesson.ends_at)}, {lesson.learner_name}
                  </span>
                  <StatusPill label={word} tone={LESSON_TONE[word] ?? "grey"} />
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}
    </Card>
  );
}

/** "1 request waiting · 3 h", or null when there are none. */
export function requestsWaiting(pending: LiveInstructor["pending_requests"], now: number): string | null {
  const count = Number(pending?.count ?? 0);
  if (!Number.isFinite(count) || count <= 0) return null;
  const label = `${count} request${count === 1 ? "" : "s"} waiting`;
  const oldest = pending?.oldest_at ? Date.parse(pending.oldest_at) : NaN;
  if (!Number.isFinite(oldest)) return label;
  const minutes = Math.max(0, Math.floor((now - oldest) / 60_000));
  const age = minutes < 60 ? `${minutes} min` : minutes < 48 * 60 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 1440)} days`;
  return `${label} · ${count === 1 ? "" : "oldest "}${age}`;
}

const LESSON_STATUS: Record<string, string> = {
  pending: "Requested",
  confirmed: "Booked",
  in_progress: "In progress",
  completed: "Done",
  no_show: "No-show",
};

const LESSON_TONE: Record<string, StatusTone> = {
  Requested: "amber",
  "In progress": "mint",
  "Not started": "amber",
  "No-show": "red",
};

/** A booked lesson whose end has passed without a start was never taught. */
function lessonStatus(lesson: { status: string; ends_at: string }, now: number): string {
  if (lesson.status === "confirmed" && Date.parse(lesson.ends_at) <= now) return "Not started";
  return LESSON_STATUS[lesson.status] ?? lesson.status;
}

/**
 * The working day as a bar: working hours as the card colour on a grey track,
 * lessons solid, requests dashed, blocked time outlined, now as a line. Gaps
 * inside working hours are free.
 */
function DayTimeline({ instructor, now }: { instructor: LiveInstructor; now: number }) {
  const { status } = instructor;
  const points = [
    ...status.working_windows.flatMap((w) => [Date.parse(w.from), Date.parse(w.to)]),
    ...instructor.lessons_today.flatMap((l) => [Date.parse(l.starts_at), Date.parse(l.ends_at)]),
  ];
  if (!points.length) {
    return <p className="mt-3 text-sm text-fg2">No working hours or lessons today.</p>;
  }
  const hour = 3_600_000;
  const start = Math.floor(Math.min(...points, now) / hour) * hour;
  const end = Math.ceil(Math.max(...points, now) / hour) * hour;
  const span = Math.max(end - start, hour);
  const pos = (t: number) => `${((Math.min(Math.max(t, start), end) - start) / span) * 100}%`;
  const width = (a: number, b: number) => `${(Math.max(0, Math.min(b, end) - Math.max(a, start)) / span) * 100}%`;
  const ticks: number[] = [];
  const step = span > 10 * hour ? 3 * hour : 2 * hour;
  // Inner ticks only: a label centred on either edge would hang off the card.
  for (let t = Math.ceil(start / step) * step; t < end; t += step) if (t > start) ticks.push(t);

  const summary = `${instructor.name} today: ${instructor.lessons_today.length} lessons. ${
    status.free_windows.length ? `Free ${status.free_windows.map((w) => `${time(w.from)} to ${time(w.to)}`).join(", ")}.` : "No free time left."
  }`;

  return (
    <div className="mt-4" role="img" aria-label={summary}>
      <div className="relative h-8 overflow-hidden rounded-inner bg-grey">
        {status.working_windows.map((w) => (
          <span
            key={w.from}
            className="absolute inset-y-0 border-[1.5px] border-line bg-card"
            style={{ left: pos(Date.parse(w.from)), width: width(Date.parse(w.from), Date.parse(w.to)) }}
          />
        ))}
        {instructor.blocks_today.map((b) => (
          <span
            key={b.starts_at}
            title={`${b.label} ${time(b.starts_at)} to ${time(b.ends_at)}`}
            className="absolute inset-y-1 rounded-[6px] border-[1.5px] border-fg3 bg-grey2"
            style={{ left: pos(Date.parse(b.starts_at)), width: width(Date.parse(b.starts_at), Date.parse(b.ends_at)) }}
          />
        ))}
        {instructor.lessons_today.map((l) => (
          <span
            key={l.id}
            title={`${l.learner_name} ${time(l.starts_at)} to ${time(l.ends_at)}`}
            className={`absolute inset-y-1 rounded-[6px] ${
              l.status === "pending"
                ? "border-[1.5px] border-dashed border-fg1 bg-mint-soft"
                : l.status === "completed" || l.status === "no_show"
                  ? "bg-fg3"
                  : "bg-primary"
            }`}
            style={{ left: pos(Date.parse(l.starts_at)), width: width(Date.parse(l.starts_at), Date.parse(l.ends_at)) }}
          />
        ))}
        {now >= start && now <= end ? (
          <span aria-hidden className="absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-fg1" style={{ left: pos(now) }} />
        ) : null}
      </div>
      <div className="relative mt-1 h-5 text-[12.5px] leading-5 text-fg3">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: pos(t) }}>
            {time(new Date(t).toISOString())}
          </span>
        ))}
      </div>
    </div>
  );
}
