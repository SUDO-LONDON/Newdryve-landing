"use client";

import { time } from "@/lib/organisations/format";
import { Card, EmptyCopy } from "@/components/organisations/ui";
import { londonMinutes, milesText, type DayItem, type DeskCandidate, type SchoolDay } from "@/lib/organisations/requests";

/**
 * Every instructor's day on one shared time axis, one row each: working hours
 * as the card colour on a grey track, lessons solid, requests dashed, a request
 * the school is still deciding in pink, blocked and personal time outlined,
 * private lessons filled grey, routines amber, sick days red. With `highlight`,
 * the requested time is a pink band across every row; with `candidates`, rows
 * can be chosen and say who is free.
 */
export default function SchoolDayBoard({
  day,
  highlight,
  candidates,
  selectedId,
  onSelect,
}: {
  day: SchoolDay;
  highlight?: { starts_at: string; ends_at: string } | null;
  candidates?: DeskCandidate[];
  selectedId?: string | null;
  onSelect?: (instructorId: string) => void;
}) {
  const byId = new Map((candidates ?? []).map((c) => [c.instructor_id, c]));
  const points: number[] = [];
  for (const row of day.instructors) {
    for (const w of row.working_hours) points.push(londonMinutes(w.start), londonMinutes(w.end));
    for (const item of row.items) {
      if (item.kind === "sick") continue;
      points.push(londonMinutes(item.starts_at), endMinutes(item));
    }
  }
  if (highlight) points.push(londonMinutes(highlight.starts_at), londonMinutes(highlight.ends_at));
  const start = Math.min(7 * 60, ...points.map((p) => Math.floor(p / 60) * 60));
  const end = Math.max(19 * 60, ...points.map((p) => Math.ceil(p / 60) * 60));
  const span = Math.max(end - start, 60);
  const pos = (m: number) => `${((Math.min(Math.max(m, start), end) - start) / span) * 100}%`;
  const width = (a: number, b: number) => `${(Math.max(0, Math.min(b, end) - Math.max(a, start)) / span) * 100}%`;
  // A label every two hours: "10:00am" does not fit hourly at this width.
  const ticks: number[] = [];
  for (let t = Math.ceil((start + 60) / 120) * 120; t < end; t += 120) ticks.push(t);

  if (!day.instructors.length) {
    return (
      <Card as="div">
        <EmptyCopy icon="users" title="No instructors yet" />
      </Card>
    );
  }

  return (
    <Card as="div" pad="p-0" className="overflow-x-auto">
      <div className="min-w-[720px]">
        <div className="flex border-b-[1.5px] border-line text-fg2">
          <div className="w-44 shrink-0 px-4 py-2.5 text-sm font-semibold">Instructor</div>
          <div className="relative h-10 flex-1 text-[12.5px]">
            {ticks.map((t) => (
              <span key={t} className="absolute top-3 -translate-x-1/2" style={{ left: pos(t) }}>
                {clock(t)}
              </span>
            ))}
          </div>
        </div>
        <ul>
          {day.instructors.map((row) => {
            const candidate = byId.get(row.instructor_id);
            const selected = selectedId === row.instructor_id;
            const selectable = Boolean(onSelect && candidate?.available);
            const label = candidate
              ? candidate.available
                ? `Free${milesText(candidate.miles) ? `, ${milesText(candidate.miles)} away` : ""}`
                : candidate.unavailable_reason === "no_lesson_type"
                  ? "Doesn't teach this lesson"
                  : "Busy then"
              : null;
            return (
              <li key={row.instructor_id} className={`flex border-b-[1.5px] border-line last:border-b-0 ${selected ? "bg-mint-soft" : ""}`}>
                <div className="flex w-44 shrink-0 flex-col justify-center px-4 py-2">
                  {selectable ? (
                    <button
                      type="button"
                      onClick={() => onSelect!(row.instructor_id)}
                      aria-pressed={selected}
                      className="min-h-11 w-full rounded-inner text-left"
                    >
                      <span className="block truncate text-[15px] font-semibold">{row.name}</span>
                      <span className="block text-[13px] font-semibold text-success">{selected ? "Chosen" : label}</span>
                    </button>
                  ) : (
                    <>
                      <span className="block truncate text-[15px] font-semibold">{row.name}</span>
                      {label ? <span className="block text-[13px] text-fg2">{label}</span> : null}
                    </>
                  )}
                </div>
                <div className="relative my-2.5 mr-4 h-9 flex-1 self-center overflow-hidden rounded-inner bg-grey">
                  {row.working_hours.map((w) => (
                    <span
                      key={`${w.start}-${w.end}`}
                      className="absolute inset-y-0 border-[1.5px] border-line bg-card"
                      style={{ left: pos(londonMinutes(w.start)), width: width(londonMinutes(w.start), londonMinutes(w.end)) }}
                    />
                  ))}
                  {highlight ? (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 border-x-[1.5px] border-pink-tint bg-pink-soft"
                      style={{
                        left: pos(londonMinutes(highlight.starts_at)),
                        width: width(londonMinutes(highlight.starts_at), londonMinutes(highlight.ends_at)),
                      }}
                    />
                  ) : null}
                  {row.items.map((item, index) => (
                    <span
                      key={`${item.kind}-${item.id ?? index}-${item.starts_at}`}
                      title={`${item.title} ${item.kind === "sick" ? "" : `${time(item.starts_at)} to ${time(item.ends_at)}`}${item.pickup_label ? `, ${item.pickup_label}` : ""}${
                        item.kind === "request" ? `, ${item.held_by_school ? "waiting for you" : "waiting for the instructor"}` : ""
                      }`}
                      className={`absolute inset-y-1 overflow-hidden truncate rounded-[6px] px-1.5 text-[12px] font-semibold leading-7 ${itemClass(item)}`}
                      style={
                        item.kind === "sick"
                          ? { left: 0, right: 0 }
                          : { left: pos(londonMinutes(item.starts_at)), width: width(londonMinutes(item.starts_at), endMinutes(item)) }
                      }
                    >
                      {item.kind === "lesson" || item.kind === "request" || item.kind === "sick" ? item.title : ""}
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        <Legend />
      </div>
    </Card>
  );
}

/** Minutes past midnight as the portal writes a time ("10:00am"): a winter date, so London is UTC. */
function clock(minutes: number): string {
  return time(new Date(Date.UTC(2026, 0, 1, 0, minutes)).toISOString());
}

/** An item that runs past midnight ends at the axis's end. */
function endMinutes(item: DayItem): number {
  const end = londonMinutes(item.ends_at);
  return end <= londonMinutes(item.starts_at) ? 24 * 60 : end;
}

const WORKING = "border-[1.5px] border-line bg-card";
const LESSON = "bg-primary text-on-primary";
const WAITING_INSTRUCTOR = "border-[1.5px] border-dashed border-fg1 bg-mint-soft text-fg1";
const WAITING_SCHOOL = "border-[1.5px] border-dashed border-on-tint bg-pink-tint text-on-tint";
const PRIVATE = "border-[1.5px] border-fg3 bg-line";
const BLOCKED = "border-[1.5px] border-fg3 bg-grey2";
const ROUTINE = "bg-amber-soft text-amber-ink";

function itemClass(item: DayItem): string {
  if (item.kind === "request" && item.held_by_school) return WAITING_SCHOOL;
  if (item.kind === "request") return WAITING_INSTRUCTOR;
  if (item.kind === "lesson") {
    return item.status === "completed" || item.status === "no_show" ? "bg-fg3 text-on-primary" : LESSON;
  }
  if (item.kind === "private") return PRIVATE;
  if (item.kind === "sick") return "bg-red-soft text-red-ink";
  if (item.kind === "routine") return ROUTINE;
  return BLOCKED;
}

function Legend() {
  const keys: Array<[string, string]> = [
    [WORKING, "Working hours"],
    [LESSON, "Lesson"],
    [WAITING_INSTRUCTOR, "Waiting for the instructor"],
    [WAITING_SCHOOL, "Waiting for you"],
    [PRIVATE, "Their private lesson"],
    [BLOCKED, "Blocked"],
    [ROUTINE, "Routine"],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-t-[1.5px] border-line px-4 py-3 text-[13px] leading-[18px] text-fg2">
      {keys.map(([cls, label]) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden className={`inline-block h-3.5 w-6 rounded-[4px] ${cls}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
