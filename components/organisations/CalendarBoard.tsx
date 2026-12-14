"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BookingForm, { type CalendarSlot } from "@/components/organisations/BookingForm";
import { HeldCard } from "@/components/organisations/DeskBoard";
import { Card, Checkbox, EmptyCopy, IconButton, KV, Notice, Pill, Segmented, Sheet, StatusPill, TextButton } from "@/components/organisations/ui";
import { call, errorMessage } from "@/lib/organisations/call";
import {
  SLOT_MINUTES,
  calendarHref,
  clockLabel,
  dayWithHolds,
  gridHours,
  initials,
  isFreeSlot,
  isOffHours,
  isSickDay,
  isWaiting,
  itemStatusLabel,
  londonInstant,
  londonMinutes,
  placeItems,
  tintFor,
  weekOf,
  type CalendarDay,
  type CalendarItem,
  type CalendarView,
  type SchoolCalendar,
} from "@/lib/organisations/calendar";
import type { DeskHold, DeskHoldMade, DeskHoldsResponse, DeskLearner, DeskSchool } from "@/lib/organisations/desk";
import { addDays, day, londonDateOf, shortDate, time } from "@/lib/organisations/format";

/** Half an hour of the grid, in pixels. */
const ROW = 24;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Owned = CalendarItem & { owner: number };
type SheetState =
  | { kind: "book"; slot: CalendarSlot }
  | { kind: "held"; made: DeskHoldMade }
  | { kind: "item"; item: Owned; date: string }
  | { kind: "people" }
  | null;

/** "14 to 20 Dec 2026", "28 Dec to 3 Jan 2027", or one day: "Mon 14 Dec 2026". */
export function rangeLabel(dates: string[]): string {
  const first = dates[0]!;
  const last = dates[dates.length - 1]!;
  const [y1, m1, d1] = first.split("-").map(Number);
  const [y2, m2, d2] = last.split("-").map(Number);
  if (dates.length === 1) return `${day(first)} ${y1}`;
  if (m1 === m2 && y1 === y2) return `${d1} to ${d2} ${MONTHS[m2! - 1]} ${y2}`;
  return `${d1} ${MONTHS[m1! - 1]}${y1 === y2 ? "" : ` ${y1}`} to ${d2} ${MONTHS[m2! - 1]} ${y2}`;
}

function weekday(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]!;
}

/** Runs of half hours that share a state, as [from, to) minute spans. */
function spans(start: number, end: number, test: (minutes: number) => boolean): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let m = start; m < end; m += SLOT_MINUTES) {
    if (!test(m)) continue;
    const last = out[out.length - 1];
    if (last && last[1] === m) last[1] = m + SLOT_MINUTES;
    else out.push([m, m + SLOT_MINUTES]);
  }
  return out;
}

/**
 * The school's calendar (ADR-109), like a desktop calendar: a week of days or
 * one day with a column per instructor, instructors ticked on and off at the
 * side, and the time now as a line. Lessons are view only; a free half hour
 * inside someone's working hours opens the booking panel for that time.
 */
export default function CalendarBoard({
  school,
  initial,
  initialHolds,
  learners,
  view: startView,
  date: startDate,
  hidden: startHidden,
  viewChosen,
  now: serverNow,
}: {
  school: DeskSchool;
  initial: SchoolCalendar;
  initialHolds: DeskHold[];
  learners: DeskLearner[];
  view: CalendarView;
  date: string;
  hidden: string[];
  /** The view came from the address; otherwise a phone opens on one day. */
  viewChosen: boolean;
  now: number;
}) {
  const [view, setView] = useState<CalendarView>(startView);
  const [anchor, setAnchor] = useState(startDate);
  const [hidden, setHidden] = useState<string[]>(startHidden);
  const [data, setData] = useState<SchoolCalendar>(initial);
  const [holds, setHolds] = useState<DeskHold[]>(initialHolds);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(serverNow);
  const [sheet, setSheet] = useState<SheetState>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const today = londonDateOf(new Date(now).toISOString());
  const dates = useMemo(() => (view === "week" ? weekOf(anchor) : [anchor]), [view, anchor]);
  const roster = data.instructors;
  const visible = roster.filter((i) => !hidden.includes(i.instructor_id));
  const ownerOf = useMemo(() => new Map(roster.map((i, index) => [i.instructor_id, index])), [roster]);

  // Each instructor's day, with the school's live holds drawn in.
  const dayOf = useCallback(
    (instructorId: string, date: string): CalendarDay => {
      const found = roster.find((i) => i.instructor_id === instructorId)?.days.find((d) => d.date === date);
      return dayWithHolds(instructorId, found ?? { date, working_hours: [], items: [] }, holds);
    },
    [roster, holds]
  );
  const shownDays = visible.flatMap((i) => dates.map((date) => dayOf(i.instructor_id, date)));
  const { start, end } = gridHours(shownDays);
  const height = ((end - start) / SLOT_MINUTES) * ROW;

  // The time now moves once a minute.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // A phone opens on one day, unless the address says otherwise.
  useEffect(() => {
    // The screen width is only known in the browser, after the server's first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!viewChosen && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 639px)").matches) setView("day");
  }, [viewChosen]);

  // The address follows the view, so a reload or a shared link opens the same calendar.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", calendarHref(view, anchor, hidden));
  }, [view, anchor, hidden]);

  // Fetch only what the loaded days don't cover.
  const load = useCallback(async (force = false) => {
    const from = dates[0]!;
    const to = dates[dates.length - 1]!;
    if (!force && from >= data.from && to <= data.to) return;
    setLoading(true);
    setError(null);
    try {
      const [next, held] = await Promise.all([
        call<SchoolCalendar>(`/organisations/api/desk/calendar?from=${from}&days=${dates.length}`),
        force ? call<DeskHoldsResponse>("/organisations/api/desk/holds") : Promise.resolve(null),
      ]);
      setData(next);
      if (held) setHolds(held.items ?? []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [dates, data.from, data.to]);

  useEffect(() => {
    // Fetching when the dates move is what this effect is for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Open at the working day, or at the time now on today.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const nowMinutes = londonMinutes(new Date(serverNow).toISOString());
    const target = dates.includes(londonDateOf(new Date(serverNow).toISOString())) ? nowMinutes - 90 : 8 * 60;
    el.scrollTop = Math.max(0, ((target - start) / SLOT_MINUTES) * ROW);
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const step = view === "week" ? 7 : 1;
  const toggle = (id: string) => setHidden((list) => (list.includes(id) ? list.filter((h) => h !== id) : [...list, id]));

  function openSlot(date: string, minutes: number, instructorIds: string[]) {
    const free = instructorIds.filter((id) => isFreeSlot(dayOf(id, date), minutes, now));
    if (!free.length) return;
    setSheet({
      kind: "book",
      slot: {
        date,
        starts_at: londonInstant(date, minutes),
        instructors: free.map((id) => ({ id, name: roster.find((i) => i.instructor_id === id)?.name ?? "Instructor" })),
      },
    });
  }

  // Columns: a week is one per day, every ticked instructor in it; a day is one per instructor.
  const columns = view === "week"
    ? dates.map((date) => ({ key: date, date, instructorIds: visible.map((i) => i.instructor_id) }))
    : visible.map((i) => ({ key: i.instructor_id, date: anchor, instructorIds: [i.instructor_id] }));

  const nowMinutes = londonMinutes(new Date(now).toISOString());
  const nowTop = ((nowMinutes - start) / SLOT_MINUTES) * ROW;
  const showNow = dates.includes(today) && nowMinutes >= start && nowMinutes <= end;

  const people = (
    <div>
      <ul className="space-y-0.5" aria-label="Instructors to show">
        {roster.map((i, index) => {
          const tint = tintFor(index);
          return (
            <li key={i.instructor_id}>
              <Checkbox
                checked={!hidden.includes(i.instructor_id)}
                onChange={() => toggle(i.instructor_id)}
                label={
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden className={`inline-block size-3.5 rounded-full border-[1.5px] ${tint.fill} ${tint.edge}`} />
                    {i.name}
                  </span>
                }
              />
            </li>
          );
        })}
      </ul>
      {hidden.length ? (
        <TextButton className="mt-2" onClick={() => setHidden([])}>Show everyone</TextButton>
      ) : null}
    </div>
  );

  if (!roster.length) {
    return (
      <Card>
        <EmptyCopy icon="users" title="No instructors yet" body="Instructors appear here once they join your school and can take lessons through it." />
      </Card>
    );
  }

  return (
    <div className="flex gap-6">
      <aside className="hidden w-56 shrink-0 lg:block" aria-label="Instructors">
        <h2 className="mb-2 font-heading text-lg leading-tight tracking-[-0.02em]">Instructors</h2>
        {people}
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Pill variant="secondary" small onClick={() => setAnchor(today)} disabled={dates.includes(today)}>Today</Pill>
          <IconButton icon="back" label={view === "week" ? "Previous week" : "Previous day"} onClick={() => setAnchor((d) => addDays(d, -step))} />
          <IconButton icon="chevron" label={view === "week" ? "Next week" : "Next day"} onClick={() => setAnchor((d) => addDays(d, step))} />
          <h2 className="min-w-0 font-heading text-xl leading-tight tracking-[-0.02em]" aria-live="polite">{rangeLabel(dates)}</h2>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Pill variant="secondary" small icon="users" className="lg:hidden" onClick={() => setSheet({ kind: "people" })}>
              Instructors{hidden.length ? `, ${roster.length - hidden.length} of ${roster.length}` : ""}
            </Pill>
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]}
            />
          </div>
        </div>

        {error ? <Notice tone="red" icon="alert" className="mb-4">{error}</Notice> : null}

        <Card pad="p-0" className="overflow-hidden" aria-busy={loading || undefined}>
          {visible.length === 0 ? (
            <EmptyCopy icon="users" title="Everyone is hidden" body="Tick an instructor to see their lessons." action={<Pill small onClick={() => setHidden([])}>Show everyone</Pill>} />
          ) : (
            <div className="overflow-x-auto">
              <div style={{ minWidth: view === "week" ? 760 : 64 + columns.length * 160 }} className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
                {/* Column headings */}
                <div className="flex border-b-[1.5px] border-line">
                  <div className="w-16 shrink-0" />
                  {columns.map((col) => (
                    <div key={col.key} className="min-w-0 flex-1 border-l-[1.5px] border-line px-2 py-2 text-center">
                      {view === "week" ? (
                        <WeekHeading date={col.date} today={col.date === today} sick={visible.filter((i) => isSickDay(dayOf(i.instructor_id, col.date))).map((i) => i.name)} />
                      ) : (
                        <InstructorHeading
                          name={roster.find((i) => i.instructor_id === col.instructorIds[0])?.name ?? ""}
                          index={ownerOf.get(col.instructorIds[0]!) ?? 0}
                          sick={isSickDay(dayOf(col.instructorIds[0]!, col.date))}
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* The grid */}
                <div ref={scroller} className="max-h-[calc(100vh-260px)] min-h-[420px] overflow-y-auto">
                  <div className="relative flex" style={{ height }}>
                    <div className="relative w-16 shrink-0" aria-hidden>
                      {Array.from({ length: (end - start) / 60 }, (_, h) => (
                        <span key={h} className="absolute right-2 -translate-y-1/2 text-[11.5px] leading-none text-fg2" style={{ top: h * 2 * ROW }}>
                          {h === 0 ? "" : clockLabel(start + h * 60)}
                        </span>
                      ))}
                    </div>
                    {columns.map((col) => (
                      <Column
                        key={col.key}
                        date={col.date}
                        days={col.instructorIds.map((id) => ({ id, day: dayOf(id, col.date) }))}
                        ownerOf={ownerOf}
                        start={start}
                        end={end}
                        now={now}
                        week={view === "week"}
                        names={new Map(roster.map((i) => [i.instructor_id, i.name]))}
                        onSlot={(minutes) => openSlot(col.date, minutes, col.instructorIds)}
                        onItem={(item) => setSheet({ kind: "item", item, date: col.date })}
                      />
                    ))}
                    {/* Hour lines */}
                    <div aria-hidden className="pointer-events-none absolute inset-y-0 left-16 right-0">
                      {Array.from({ length: (end - start) / 60 }, (_, h) => (
                        <div key={h} className="absolute inset-x-0 border-t-[1.5px] border-line" style={{ top: h * 2 * ROW }} />
                      ))}
                    </div>
                    {showNow ? (
                      <div
                        aria-hidden
                        className="pointer-events-none absolute right-0 z-10 h-0.5 bg-red-ink"
                        style={{
                          top: nowTop,
                          left: view === "week" ? `calc(64px + (100% - 64px) * ${dates.indexOf(today)} / 7)` : 64,
                          width: view === "week" ? "calc((100% - 64px) / 7)" : "calc(100% - 64px)",
                        }}
                      >
                        <span className="absolute -left-1.5 -top-[5px] size-3 rounded-full bg-red-ink" />
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>
        <p className="mt-3 text-sm text-fg2">
          Click a free time to hold it for a caller. Solid: booked. Dashed: waiting for someone to confirm. Grey: not working or busy.
        </p>
      </div>

      <Sheet
        open={sheet !== null}
        title={
          sheet?.kind === "book" ? "Hold this time"
            : sheet?.kind === "held" ? "Held"
              : sheet?.kind === "people" ? "Instructors"
                : sheet?.kind === "item" ? sheet.item.title
                  : ""
        }
        onClose={() => setSheet(null)}
      >
        {sheet?.kind === "book" ? (
          <BookingForm
            school={school}
            slot={sheet.slot}
            learners={learners}
            onCancel={() => setSheet(null)}
            onHeld={(made) => {
              setSheet({ kind: "held", made });
              void load(true);
            }}
          />
        ) : sheet?.kind === "held" ? (
          <HeldCard made={sheet.made} onClose={() => setSheet(null)} />
        ) : sheet?.kind === "people" ? (
          people
        ) : sheet?.kind === "item" ? (
          <ItemDetails item={sheet.item} date={sheet.date} instructor={roster[sheet.item.owner]?.name ?? ""} />
        ) : null}
      </Sheet>
    </div>
  );
}

function WeekHeading({ date, today, sick }: { date: string; today: boolean; sick: string[] }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[12.5px] font-semibold text-fg2">{weekday(date)}</span>
      <span
        aria-current={today ? "date" : undefined}
        className={`inline-flex size-9 items-center justify-center rounded-full font-heading text-lg leading-none ${today ? "bg-primary text-on-primary" : ""}`}
      >
        {Number(date.slice(8, 10))}
      </span>
      {sick.map((name) => <StatusPill key={name} label={`${name.split(/\s+/)[0]} off sick`} tone="red" />)}
    </div>
  );
}

function InstructorHeading({ name, index, sick }: { name: string; index: number; sick: boolean }) {
  const tint = tintFor(index);
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="inline-flex max-w-full items-center gap-2">
        <span aria-hidden className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[11px] font-bold ${tint.fill} ${tint.edge}`}>
          {initials(name)}
        </span>
        <span className="truncate text-[15px] font-semibold">{name}</span>
      </span>
      {sick ? <StatusPill label="Off sick" tone="red" /> : null}
    </div>
  );
}

function Column({
  date,
  days,
  ownerOf,
  names,
  start,
  end,
  now,
  week,
  onSlot,
  onItem,
}: {
  date: string;
  days: Array<{ id: string; day: CalendarDay }>;
  ownerOf: Map<string, number>;
  names: Map<string, string>;
  start: number;
  end: number;
  now: number;
  week: boolean;
  onSlot: (minutes: number) => void;
  onItem: (item: Owned) => void;
}) {
  // Grey where nobody in the column works (or they are off sick).
  const off = spans(start, end, (m) => days.every(({ day }) => isSickDay(day) || isOffHours(day, m)));
  const freeCells: number[] = [];
  for (let m = start; m < end; m += SLOT_MINUTES) {
    if (days.some(({ day }) => isFreeSlot(day, m, now))) freeCells.push(m);
  }
  const merged: CalendarDay = {
    date,
    working_hours: [],
    items: days.flatMap(({ id, day }) => day.items.map((item) => ({ ...item, owner: ownerOf.get(id) ?? 0 }) as Owned)),
  };
  const placed = placeItems(merged);
  const label = week ? day(date) : `${names.get(days[0]?.id ?? "") ?? ""}, ${day(date)}`;

  return (
    <div className="relative min-w-0 flex-1 border-l-[1.5px] border-line">
      {off.map(([from, to]) => (
        <div key={from} aria-hidden className="absolute inset-x-0 bg-grey" style={{ top: ((from - start) / SLOT_MINUTES) * ROW, height: ((to - from) / SLOT_MINUTES) * ROW }} />
      ))}
      {freeCells.map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onSlot(m)}
          aria-label={`Hold ${clockLabel(m)}, ${label}`}
          className="group absolute inset-x-0 flex items-start px-1.5 text-left hover:bg-mint-soft focus-visible:bg-mint-soft"
          style={{ top: ((m - start) / SLOT_MINUTES) * ROW, height: ROW }}
        >
          <span className="hidden truncate text-[11.5px] font-semibold leading-6 text-fg1 group-hover:inline group-focus-visible:inline">
            {clockLabel(m)}
          </span>
        </button>
      ))}
      {placed.map(({ item, from, to, lane, lanes }) => {
        const owned = item as Owned;
        const top = ((Math.max(from, start) - start) / SLOT_MINUTES) * ROW;
        const h = Math.max(20, ((Math.min(to, end) - Math.max(from, start)) / SLOT_MINUTES) * ROW - 2);
        const busy = owned.kind === "block" || owned.kind === "event" || owned.kind === "routine" || owned.kind === "private";
        const tint = tintFor(owned.owner);
        const look = busy
          ? "bg-grey2 border-line text-fg2"
          : `${tint.fill} ${tint.edge} text-fg1 ${isWaiting(owned) ? "border-dashed" : "border-solid"}`;
        const who = names.get([...ownerOf].find(([, index]) => index === owned.owner)?.[0] ?? "") ?? "";
        return (
          <button
            key={`${owned.kind}:${owned.id ?? owned.starts_at}:${owned.owner}`}
            type="button"
            onClick={() => onItem(owned)}
            aria-label={`${owned.title}${who ? ` with ${who}` : ""}, ${time(owned.starts_at)} to ${time(owned.ends_at)}, ${itemStatusLabel(owned)}`}
            className={`absolute z-[5] overflow-hidden rounded-inner border-[1.5px] px-1.5 py-0.5 text-left ${look}`}
            style={{
              top: top + 1,
              height: h,
              left: `calc(${(lane / lanes) * 100}% + 2px)`,
              width: `calc(${100 / lanes}% - 4px)`,
            }}
          >
            <span className="flex min-w-0 items-center gap-1 text-[12.5px] font-semibold leading-4">
              {week && !busy ? (
                <span aria-hidden className="shrink-0 rounded-full bg-card px-1 text-[10.5px] font-bold leading-[14px]">{initials(who)}</span>
              ) : null}
              <span className="truncate">{owned.title}</span>
            </span>
            {h >= 36 ? (
              <span className="block truncate text-[11.5px] leading-4 text-fg2">
                {time(owned.starts_at)} to {time(owned.ends_at)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function ItemDetails({ item, date, instructor }: { item: Owned; date: string; instructor: string }) {
  return (
    <div>
      <KV first label="Instructor" value={instructor || "Instructor"} />
      <KV label="When" value={`${day(date)}, ${time(item.starts_at)} to ${time(item.ends_at)}`} />
      {item.pickup_label ? <KV label="Pickup" value={item.pickup_label} /> : null}
      <KV label="Status" value={itemStatusLabel(item)} />
      {item.kind === "hold" && item.expires_at ? (
        <KV label="Held until" value={`${time(item.expires_at)}, ${shortDate(item.expires_at)}`} />
      ) : null}
      <p className="mt-4 text-sm text-fg2">
        {item.kind === "hold"
          ? "Resend the link or let the time go from Students, under Waiting to confirm."
          : "Lessons are changed by the instructor or the learner in the Newdryve app."}
      </p>
    </div>
  );
}
