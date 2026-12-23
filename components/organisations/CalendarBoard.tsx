"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AppBar from "@/components/organisations/AppBar";
import BookingForm, { type CalendarSlot } from "@/components/organisations/BookingForm";
import { HeldCard } from "@/components/organisations/DeskBoard";
import DeskDialogs, { type DeskJob } from "@/components/organisations/DeskDialogs";
import GoogleEventActions from "@/components/organisations/GoogleEventActions";
import { usePortal } from "@/components/organisations/PortalShell";
import {
  anchorOf,
  CloseButton,
  EmptyCopy,
  Icon,
  IconButton,
  Menu,
  MenuItem,
  Notice,
  overlayOpen,
  Pill,
  Popover,
  TextButton,
  Toast,
  useConfirm,
  Wordmark,
  type Anchor,
  type IconName,
} from "@/components/organisations/ui";
import { call, errorMessage } from "@/lib/organisations/call";
import {
  SLOT_MINUTES,
  calendarHref,
  clockLabel,
  colourFor,
  datesFor,
  dayWithHolds,
  gridHours,
  isBusyTime,
  isFreeSlot,
  isOffHours,
  isSickDay,
  isWaiting,
  itemStatusLabel,
  joinCalendars,
  londonInstant,
  londonMinutes,
  monthLabel,
  monthOf,
  placeItems,
  shortClock,
  shortRange,
  stepAnchor,
  titleFor,
  addMonths,
  type CalendarDay,
  type CalendarItem,
  type CalendarView,
  type SchoolCalendar,
} from "@/lib/organisations/calendar";
import type { DeskHold, DeskHoldMade, DeskHoldsResponse, DeskLearner, DeskPackage, DeskSchool } from "@/lib/organisations/desk";
import { addDays, day, londonDateOf, longDate, shortDate, time } from "@/lib/organisations/format";

/** Half an hour of the grid, in pixels: an hour is 48, as a desktop calendar's. */
const ROW = 24;
/** From this many instructors, the calendar opens on a day, not a week. */
const CROWDED = 4;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const VIEWS: Array<{ value: CalendarView; label: string }> = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

type Owned = CalendarItem & { owner: number };
type Open =
  | { kind: "book"; slot: CalendarSlot; minutes: number; anchor: Anchor | null }
  | { kind: "held"; made: DeskHoldMade; anchor: Anchor | null }
  | { kind: "item"; item: Owned; date: string; anchor: Anchor | null }
  | null;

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

/** How a lesson is drawn: filled with its instructor's colour when booked, outlined in it while it waits, grey when it is the instructor's own time. */
function blockLook(item: Owned): string {
  const colour = colourFor(item.owner);
  if (isBusyTime(item)) return "border border-card bg-grey2 text-fg2";
  if (isWaiting(item)) return `border-[1.5px] bg-card ${colour.edge} ${colour.ink} ${item.kind === "hold" ? "border-dashed" : ""}`;
  return `border border-card ${colour.fill} text-on-cal`;
}

/**
 * The school's calendar (ADR-109), laid out as a desktop calendar (the
 * owner's decision of 15 Dec 2026): Today, the arrows and the month in the
 * top bar with Day, Week and Month beside them; Create, a small month and the
 * instructors down the side; the grid in a white panel. A lesson opens beside
 * itself; a free half hour inside someone's working hours opens a new lesson
 * there. T, D, W, M, J and K work as they do in one.
 */
export default function CalendarBoard({
  school,
  initial,
  initialHolds,
  learners,
  packages = [],
  view: startView,
  date: startDate,
  shown: startShown,
  viewChosen,
  now: serverNow,
}: {
  school: DeskSchool;
  initial: SchoolCalendar;
  initialHolds: DeskHold[];
  learners: DeskLearner[];
  packages?: DeskPackage[];
  view: CalendarView;
  date: string;
  /** The instructors ticked. Nobody, unless the address says: the office opens the one diary it wants. */
  shown: string[];
  /** The view came from the address; otherwise a phone opens on one day. */
  viewChosen: boolean;
  now: number;
}) {
  const router = useRouter();
  const operator = usePortal().role === "operator";
  // A week of four or more instructors is too many lessons side by side to read,
  // so a bigger school opens on today, a column each, unless the address says otherwise.
  const [view, setView] = useState<CalendarView>(!viewChosen && initial.instructors.length >= CROWDED ? "day" : startView);
  const [anchor, setAnchor] = useState(startDate);
  // A school with one instructor has nobody to choose between.
  const [shown, setShown] = useState<string[]>(initial.instructors.length === 1 ? [initial.instructors[0]!.instructor_id] : startShown);
  const [data, setData] = useState<SchoolCalendar>(initial);
  const [holds, setHolds] = useState<DeskHold[]>(initialHolds);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(serverNow);
  const [open, setOpen] = useState<Open>(null);
  const [draft, setDraft] = useState<{ instructorId: string; minutes: number } | null>(null);
  const [job, setJob] = useState<DeskJob>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [creating, setCreating] = useState<"side" | "phone" | null>(null);
  const [side, setSide] = useState<boolean | null>(null);
  const [drawer, setDrawer] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const asked = useRef(0);

  const today = londonDateOf(new Date(now).toISOString());
  const dates = useMemo(() => datesFor(view, anchor), [view, anchor]);
  const roster = data.instructors;
  const visible = roster.filter((i) => shown.includes(i.instructor_id));
  const picked = visible.length > 0;
  const showEveryone = () => setShown(roster.map((i) => i.instructor_id));
  const ownerOf = useMemo(() => new Map(roster.map((i, index) => [i.instructor_id, index])), [roster]);
  const names = useMemo(() => new Map(roster.map((i) => [i.instructor_id, i.name])), [roster]);
  const live = holds.filter((h) => h.status === "held");

  // Each instructor's day, with the school's live holds drawn in.
  const dayOf = useCallback(
    (instructorId: string, date: string): CalendarDay => {
      const found = roster.find((i) => i.instructor_id === instructorId)?.days.find((d) => d.date === date);
      return dayWithHolds(instructorId, found ?? { date, working_hours: [], items: [] }, holds);
    },
    [roster, holds]
  );
  const grid = view === "month" ? [] : visible.flatMap((i) => dates.map((date) => dayOf(i.instructor_id, date)));
  const { start, end } = gridHours(grid);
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
    window.history.replaceState(window.history.state, "", calendarHref(view, anchor, shown));
  }, [view, anchor, shown]);

  // Fetch only what the loaded days don't cover, a week at a time.
  const load = useCallback(async (force = false) => {
    const from = dates[0]!;
    const to = dates[dates.length - 1]!;
    if (!force && from >= data.from && to <= data.to) return;
    const mine = ++asked.current;
    setLoading(true);
    setError(null);
    try {
      const weeks = Math.ceil(dates.length / 7);
      const [parts, held] = await Promise.all([
        Promise.all(
          Array.from({ length: weeks }, (_, w) =>
            call<SchoolCalendar>(`/organisations/api/desk/calendar?from=${addDays(from, w * 7)}&days=${Math.min(7, dates.length - w * 7)}`)
          )
        ),
        force ? call<DeskHoldsResponse>("/organisations/api/desk/holds") : Promise.resolve(null),
      ]);
      // A slower answer for days already moved away from is dropped.
      if (mine !== asked.current) return;
      setData(joinCalendars(parts));
      if (held) setHolds(held.items ?? []);
    } catch (e) {
      if (mine === asked.current) setError(errorMessage(e));
    } finally {
      if (mine === asked.current) setLoading(false);
    }
  }, [dates, data.from, data.to]);

  useEffect(() => {
    // Fetching when the dates move is what this effect is for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Open at the time now on today, or at the start of the working day.
  const timed = view !== "month";
  useEffect(() => {
    const el = scroller.current;
    if (!el || !timed) return;
    const at = new Date(serverNow).toISOString();
    const target = dates.includes(londonDateOf(at)) ? londonMinutes(at) - 120 : 8 * 60;
    el.scrollTop = Math.max(0, ((target - start) / SLOT_MINUTES) * ROW);
    // When the first instructor is ticked, and when coming back from the month.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timed, picked]);

  const go = useCallback((direction: 1 | -1) => setAnchor((d) => stepAnchor(view, d, direction)), [view]);

  // A desktop calendar's keys: T today, D, W and M the view, J or N on, K or P back, C create.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || overlayOpen()) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const key = event.key.toLowerCase();
      if (key === "t") setAnchor(today);
      else if (key === "d") setView("day");
      else if (key === "w") setView("week");
      else if (key === "m") setView("month");
      else if (key === "j" || key === "n") go(1);
      else if (key === "k" || key === "p") go(-1);
      else if (key === "c") setCreating("side");
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [today, go]);

  const toggle = (id: string) => setShown((list) => (list.includes(id) ? list.filter((s) => s !== id) : [...list, id]));
  const close = () => {
    setOpen(null);
    setDraft(null);
  };
  const changed = (text?: string) => {
    if (text) setToast(text);
    void load(true);
    router.refresh();
  };

  function openSlot(date: string, minutes: number, instructorIds: string[], el: Element) {
    const free = instructorIds.filter((id) => isFreeSlot(dayOf(id, date), minutes, now));
    if (!free.length) return;
    setDraft(null);
    setOpen({
      kind: "book",
      minutes,
      anchor: anchorOf(el),
      slot: {
        date,
        starts_at: londonInstant(date, minutes),
        instructors: free.map((id) => ({ id, name: names.get(id) ?? "Instructor" })),
      },
    });
  }

  function openHold(hold: DeskHold, el: Element) {
    const date = londonDateOf(hold.starts_at);
    setAnchor(date);
    setDrawer(false);
    setOpen({
      kind: "item",
      date,
      anchor: anchorOf(el),
      item: {
        kind: "hold",
        id: hold.id,
        starts_at: hold.starts_at,
        ends_at: hold.ends_at,
        title: `Held for ${hold.learner_name}`,
        status: "held",
        expires_at: hold.expires_at,
        owner: ownerOf.get(hold.instructor_id) ?? 0,
      },
    });
  }

  const start_job = (next: DeskJob) => {
    setCreating(null);
    setDrawer(false);
    setJob(next);
  };
  const createItems = (
    <>
      <MenuItem icon="calendar" onClick={() => start_job({ kind: "lesson" })}>Book a lesson</MenuItem>
      <MenuItem icon="user" onClick={() => start_job({ kind: "learner" })}>Add a learner</MenuItem>
      <MenuItem icon="gift" onClick={() => start_job({ kind: "sale" })}>Sell a package</MenuItem>
    </>
  );

  // Columns: a week is one per day, every ticked instructor in it; a day is one per instructor.
  const columns = view === "week"
    ? dates.map((date) => ({ key: date, date, instructorIds: visible.map((i) => i.instructor_id) }))
    : visible.map((i) => ({ key: i.instructor_id, date: anchor, instructorIds: [i.instructor_id] }));

  const nowMinutes = londonMinutes(new Date(now).toISOString());
  const nowTop = ((nowMinutes - start) / SLOT_MINUTES) * ROW;
  const showNow = timed && dates.includes(today) && nowMinutes >= start && nowMinutes <= end;
  const booking = open?.kind === "book" ? open : null;
  const unit = view === "month" ? "month" : view === "week" ? "week" : "day";

  const viewSwitch = (
    <div role="radiogroup" aria-label="View" className="inline-flex overflow-hidden rounded-full border border-line">
      {VIEWS.map((option, index) => {
        const on = option.value === view;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setView(option.value)}
            className={`min-h-10 px-4 text-sm font-semibold ${index ? "border-l border-line" : ""} ${on ? "bg-mint-soft text-fg1" : "text-fg2 hover:bg-grey hover:text-fg1"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );

  const sidePanel = (
    <div className="flex flex-col gap-5 px-3 pb-6 pt-1">
      <div className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={creating === "side"}
          onClick={() => setCreating((c) => (c === "side" ? null : "side"))}
          className="inline-flex min-h-14 items-center gap-3 rounded-field bg-card pl-4 pr-5 text-[15px] font-semibold shadow-raise hover:bg-mint-soft"
        >
          <Icon name="plus" size={24} />
          Create
          <Icon name="down" size={16} className="text-fg2" />
        </button>
        <Menu open={creating === "side"} onClose={() => setCreating(null)} label="Create">{createItems}</Menu>
      </div>

      <MiniMonth key={anchor.slice(0, 7)} anchor={anchor} today={today} shown={view === "month" ? [] : dates} onPick={(date) => { setAnchor(date); setDrawer(false); }} />

      <section aria-label="Instructors">
        <h2 className="px-2 text-sm font-semibold">Instructors</h2>
        <ul className="mt-1" aria-label="Instructors to show">
          {roster.map((i, index) => (
            <li key={i.instructor_id}>
              <label className="flex min-h-9 cursor-pointer items-center gap-3 rounded-inner px-2 text-sm hover:bg-grey">
                <input
                  type="checkbox"
                  className="size-[18px] shrink-0"
                  style={{ accentColor: colourFor(index).token }}
                  checked={shown.includes(i.instructor_id)}
                  onChange={() => toggle(i.instructor_id)}
                />
                <span className="truncate">{i.name}</span>
              </label>
            </li>
          ))}
        </ul>
        {visible.length < roster.length ? <TextButton className="ml-2 mt-1" onClick={showEveryone}>Show everyone</TextButton> : null}
        {picked && roster.length > 1 ? <TextButton className="ml-2 mt-1" onClick={() => setShown([])}>Untick everyone</TextButton> : null}
      </section>

      {live.length ? (
        <section aria-label="Waiting to confirm">
          <h2 className="px-2 text-sm font-semibold">Waiting to confirm</h2>
          <ul className="mt-1" aria-label="Held times">
            {live.map((hold) => (
              <li key={hold.id}>
                <button type="button" onClick={(e) => openHold(hold, e.currentTarget)} className="block w-full rounded-inner px-2 py-1.5 text-left hover:bg-grey">
                  <span className="block truncate text-sm font-semibold">{hold.learner_name}</span>
                  <span className="block truncate text-[12.5px] text-fg2">
                    {hold.when_label}{hold.instructor_first_name ? ` with ${hold.instructor_first_name}` : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ul className="space-y-1.5 px-2 text-[12.5px] text-fg2" aria-label="What the colours mean">
        <li className="flex items-center gap-2.5"><span aria-hidden className="h-3.5 w-6 rounded-event bg-cal-1" />Booked</li>
        <li className="flex items-center gap-2.5"><span aria-hidden className="h-3.5 w-6 rounded-event border-[1.5px] border-dashed border-cal-1" />Waiting to confirm</li>
        <li className="flex items-center gap-2.5"><span aria-hidden className="h-3.5 w-6 rounded-event bg-grey2" />Not working, or busy</li>
      </ul>
    </div>
  );

  if (!roster.length) {
    return (
      <>
        <AppBar />
        <div className="mx-auto max-w-xl px-4 py-10">
          <EmptyCopy icon="users" title="No instructors yet" body="Instructors appear here once they join your school and can take lessons through it." />
        </div>
      </>
    );
  }

  const sideDefault = operator ? "hidden lg:block" : "hidden 2xl:block";
  const sideClass = side === null ? sideDefault : side ? "hidden lg:block" : "hidden";

  return (
    <>
      <AppBar>
        <IconButton icon="menu" tone="plain" label="Menu" className="lg:hidden" onClick={() => setDrawer(true)} />
        {/* In a box of its own: the button's own display would win over a "hidden" on it. */}
        <span className="hidden lg:inline-flex">
          <IconButton
            icon="menu"
            tone="plain"
            label="Show or hide the side panel"
            onClick={() => setSide((shown) => !(shown ?? (operator || (typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1536px)").matches))))}
          />
        </span>
        <button
          type="button"
          onClick={() => setAnchor(today)}
          className="hidden min-h-10 shrink-0 items-center rounded-full border border-line px-5 text-sm font-semibold hover:bg-grey sm:inline-flex"
        >
          Today
        </button>
        <IconButton icon="back" tone="plain" label={`Previous ${unit}`} onClick={() => go(-1)} />
        <IconButton icon="chevron" tone="plain" label={`Next ${unit}`} onClick={() => go(1)} />
        <h1 className="min-w-0 truncate pl-1 text-lg leading-7 sm:text-[22px]" aria-live="polite" aria-label={titleFor(view, anchor)}>
          <span aria-hidden className="sm:hidden">{view === "day" ? day(anchor) : titleFor(view, anchor)}</span>
          <span aria-hidden className="hidden sm:inline">{titleFor(view, anchor)}</span>
        </h1>
        <IconButton icon="calendar" tone="plain" label="Go to today" className="ml-auto sm:hidden" onClick={() => setAnchor(today)} />
        <div className="ml-auto hidden shrink-0 md:block">{viewSwitch}</div>
      </AppBar>

      <div className={operator ? "flex h-[calc(100dvh-64px)] pb-14 lg:pb-0" : "flex h-[calc(100dvh-214px)] min-h-[520px]"}>
        <aside className={`w-64 shrink-0 overflow-y-auto ${sideClass}`} aria-label="Calendar tools">
          {sidePanel}
        </aside>

        <section
          aria-label="Calendar"
          aria-busy={loading || undefined}
          className={`flex min-w-0 flex-1 flex-col overflow-hidden bg-card ${operator ? "lg:mb-4 lg:mr-4 lg:rounded-card" : "rounded-card border border-line"}`}
        >
          {error ? <Notice tone="red" icon="alert" className="m-3">{error}</Notice> : null}
          {!picked ? (
            <EmptyCopy
              icon="users"
              title="Whose diary do you want to see?"
              body="Pick an instructor. You can tick more than one."
              action={
                <div className="flex max-w-xl flex-wrap justify-center gap-2">
                  {roster.map((i) => <Pill key={i.instructor_id} small variant="outline" onClick={() => setShown([i.instructor_id])}>{i.name}</Pill>)}
                  <Pill small onClick={showEveryone}>Show everyone</Pill>
                </div>
              }
            />
          ) : view === "month" ? (
            <MonthGrid
              dates={dates}
              month={anchor.slice(0, 7)}
              today={today}
              loading={loading}
              entriesOf={(date) => visible.flatMap((i) =>
                dayOf(i.instructor_id, date).items
                  .filter((item) => item.kind === "sick" || (!isBusyTime(item) && londonDateOf(item.starts_at) === date))
                  .map((item) => ({ ...item, owner: ownerOf.get(i.instructor_id) ?? 0 }) as Owned)
              )}
              nameOf={(owner) => roster[owner]?.name ?? ""}
              onDay={(date) => { setAnchor(date); setView("day"); }}
              onItem={(item, date, el) => setOpen({ kind: "item", item, date, anchor: anchorOf(el) })}
            />
          ) : (
            <div ref={scroller} className="min-h-0 flex-1 overflow-auto">
              <div style={{ minWidth: view === "week" ? 720 : 56 + columns.length * 150 }} className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
                {/* Column headings, kept in view as the hours scroll */}
                <div className="sticky top-0 z-20 flex border-b border-line bg-card">
                  <div className="w-14 shrink-0" />
                  {columns.map((col) => (
                    <div key={col.key} className="min-w-0 flex-1 border-l border-line px-1 py-2 text-center">
                      {view === "week" ? (
                        <WeekHeading
                          date={col.date}
                          today={col.date === today}
                          sick={visible.filter((i) => isSickDay(dayOf(i.instructor_id, col.date))).map((i) => i.name)}
                          onOpen={() => { setAnchor(col.date); setView("day"); }}
                        />
                      ) : (
                        <InstructorHeading
                          name={names.get(col.instructorIds[0]!) ?? ""}
                          index={ownerOf.get(col.instructorIds[0]!) ?? 0}
                          sick={isSickDay(dayOf(col.instructorIds[0]!, col.date))}
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* The hours */}
                <div className="relative flex" style={{ height }}>
                  <div className="relative w-14 shrink-0" aria-hidden>
                    {Array.from({ length: (end - start) / 60 }, (_, h) => (
                      <span key={h} className="absolute right-2 -translate-y-1/2 text-[11px] leading-none text-fg3" style={{ top: h * 2 * ROW }}>
                        {h === 0 ? "" : shortClock(start + h * 60)}
                      </span>
                    ))}
                  </div>
                  {columns.map((col) => (
                    <Column
                      key={col.key}
                      date={col.date}
                      days={col.instructorIds.map((id) => ({ id, day: dayOf(id, col.date) }))}
                      ownerOf={ownerOf}
                      names={names}
                      start={start}
                      end={end}
                      now={now}
                      week={view === "week"}
                      ghost={
                        booking && booking.slot.date === col.date && (view === "week" || col.instructorIds[0] === (draft?.instructorId ?? booking.slot.instructors[0]?.id))
                          ? { from: booking.minutes, minutes: draft?.minutes ?? 60, owner: ownerOf.get(draft?.instructorId ?? booking.slot.instructors[0]?.id ?? "") ?? 0 }
                          : null
                      }
                      onSlot={(minutes, el) => openSlot(col.date, minutes, col.instructorIds, el)}
                      onItem={(item, el) => setOpen({ kind: "item", item, date: col.date, anchor: anchorOf(el) })}
                    />
                  ))}
                  {/* Hour lines */}
                  <div aria-hidden className="pointer-events-none absolute inset-y-0 left-12 right-0">
                    {Array.from({ length: (end - start) / 60 }, (_, h) => (
                      <div key={h} className="absolute inset-x-0 border-t border-line" style={{ top: h * 2 * ROW }} />
                    ))}
                  </div>
                  {showNow ? (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute right-0 z-10 h-0.5 bg-red-ink"
                      style={{
                        top: nowTop,
                        left: view === "week" ? `calc(56px + (100% - 56px) * ${dates.indexOf(today)} / 7)` : 56,
                        width: view === "week" ? "calc((100% - 56px) / 7)" : "calc(100% - 56px)",
                      }}
                    >
                      <span className="absolute -left-1.5 -top-[5px] size-3 rounded-full bg-red-ink" />
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* A phone: the side panel as a drawer, and Create as a button over the grid. */}
      {drawer ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div aria-hidden className="absolute inset-0 bg-scrim" onClick={() => setDrawer(false)} />
          <div role="dialog" aria-label="Calendar menu" className="absolute inset-y-0 left-0 w-[300px] max-w-[85vw] overflow-y-auto bg-paper shadow-pop">
            <div className="flex items-center justify-between px-5 pb-2 pt-3">
              <Wordmark size={22} />
              <CloseButton onClick={() => setDrawer(false)} />
            </div>
            <div className="px-5 pb-4 md:hidden">{viewSwitch}</div>
            {sidePanel}
          </div>
        </div>
      ) : null}
      <div className="fixed bottom-[76px] right-4 z-20 lg:hidden">
        <button
          type="button"
          aria-label="Create"
          aria-haspopup="menu"
          aria-expanded={creating === "phone"}
          onClick={() => setCreating((c) => (c === "phone" ? null : "phone"))}
          className="inline-flex size-14 items-center justify-center rounded-field bg-card shadow-raise"
        >
          <Icon name="plus" size={26} />
        </button>
        <Menu open={creating === "phone"} onClose={() => setCreating(null)} label="Create" align="right" up>{createItems}</Menu>
      </div>

      {open?.kind === "book" ? (
        <Popover anchor={open.anchor} label="New lesson" onClose={close}>
          <BookingForm
            school={school}
            slot={open.slot}
            learners={learners}
            onCancel={close}
            onDraft={setDraft}
            onHeld={(made) => {
              setDraft(null);
              setOpen({ kind: "held", made, anchor: open.anchor });
              changed();
            }}
          />
        </Popover>
      ) : open?.kind === "held" ? (
        <Popover anchor={open.anchor} label="Held" onClose={close}>
          <div className="flex justify-end px-2 pt-2"><CloseButton onClick={close} /></div>
          <div className="px-6 pb-6"><HeldCard flat made={open.made} onClose={close} /></div>
        </Popover>
      ) : open?.kind === "item" ? (
        <Popover anchor={open.anchor} label={open.item.title} onClose={close}>
          <ItemCard
            item={open.item}
            date={open.date}
            instructor={roster[open.item.owner]?.name ?? ""}
            hold={open.item.kind === "hold" ? holds.find((h) => h.id === open.item.id) ?? null : null}
            now={now}
            onClose={close}
            onLetGo={(text) => { close(); changed(text); }}
          />
        </Popover>
      ) : null}

      <DeskDialogs job={job} school={school} learners={learners} packages={packages} onClose={() => setJob(null)} onDone={(text) => { setJob(null); changed(text); }} onHeld={() => changed()} />
      {toast ? <Toast onDone={() => setToast(null)}>{toast}</Toast> : null}
    </>
  );
}

/** The small month at the side: click a day to go to it. */
function MiniMonth({ anchor, today, shown, onPick }: { anchor: string; today: string; shown: string[]; onPick: (date: string) => void }) {
  const [month, setMonth] = useState(`${anchor.slice(0, 7)}-01`);
  const dates = monthOf(month);
  return (
    <section aria-label="Month">
      <div className="flex items-center justify-between pl-2">
        <p className="text-sm font-semibold">{monthLabel(month)}</p>
        <div className="flex">
          <button type="button" aria-label="Earlier month" onClick={() => setMonth((m) => addMonths(m, -1))} className="inline-flex size-8 items-center justify-center rounded-full text-fg2 hover:bg-grey hover:text-fg1">
            <Icon name="back" size={16} />
          </button>
          <button type="button" aria-label="Later month" onClick={() => setMonth((m) => addMonths(m, 1))} className="inline-flex size-8 items-center justify-center rounded-full text-fg2 hover:bg-grey hover:text-fg1">
            <Icon name="chevron" size={16} />
          </button>
        </div>
      </div>
      <div className="mt-1 grid grid-cols-7 justify-items-center gap-y-0.5">
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => (
          <span key={index} aria-hidden className="py-1 text-[11px] text-fg3">{letter}</span>
        ))}
        {dates.map((date) => (
          <button
            key={date}
            type="button"
            onClick={() => onPick(date)}
            aria-label={longDate(date)}
            aria-current={date === today ? "date" : undefined}
            className={`inline-flex size-8 items-center justify-center rounded-full text-xs ${
              date === today
                ? "bg-primary font-semibold text-on-primary"
                : shown.includes(date)
                  ? "bg-mint-soft text-fg1"
                  : date.slice(0, 7) === month.slice(0, 7)
                    ? "text-fg1 hover:bg-grey"
                    : "text-fg3 hover:bg-grey"
            }`}
          >
            {Number(date.slice(8, 10))}
          </button>
        ))}
      </div>
    </section>
  );
}

function WeekHeading({ date, today, sick, onOpen }: { date: string; today: boolean; sick: string[]; onOpen: () => void }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className={`text-[11.5px] font-semibold ${today ? "text-fg1" : "text-fg2"}`}>{weekday(date)}</span>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${day(date)}`}
        aria-current={today ? "date" : undefined}
        className={`inline-flex size-11 items-center justify-center rounded-full text-2xl leading-none ${today ? "bg-primary text-on-primary" : "hover:bg-grey"}`}
      >
        {Number(date.slice(8, 10))}
      </button>
      {sick.map((name) => (
        <span key={name} className="w-full truncate rounded-event bg-red-soft px-1.5 text-[11.5px] font-semibold leading-5 text-red-ink">
          {name.split(/\s+/)[0]} off sick
        </span>
      ))}
    </div>
  );
}

function InstructorHeading({ name, index, sick }: { name: string; index: number; sick: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 py-1">
      <span className="inline-flex max-w-full items-center gap-2 px-1">
        <span aria-hidden className={`size-3 shrink-0 rounded-full ${colourFor(index).fill}`} />
        <span className="truncate text-[15px] font-semibold">{name}</span>
      </span>
      {sick ? <span className="rounded-event bg-red-soft px-2 text-[11.5px] font-semibold leading-5 text-red-ink">Off sick</span> : null}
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
  ghost,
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
  /** The lesson being booked, drawn where it would go. */
  ghost: { from: number; minutes: number; owner: number } | null;
  onSlot: (minutes: number, el: Element) => void;
  onItem: (item: Owned, el: Element) => void;
}) {
  // Grey where nobody in the column works (or they are off sick).
  const off = spans(start, end, (m) => days.every(({ day: d }) => isSickDay(d) || isOffHours(d, m)));
  const freeCells: number[] = [];
  for (let m = start; m < end; m += SLOT_MINUTES) {
    if (days.some(({ day: d }) => isFreeSlot(d, m, now))) freeCells.push(m);
  }
  const merged: CalendarDay = {
    date,
    working_hours: [],
    items: days.flatMap(({ id, day: d }) => d.items.map((item) => ({ ...item, owner: ownerOf.get(id) ?? 0 }) as Owned)),
  };
  const placed = placeItems(merged);
  const label = week ? day(date) : `${names.get(days[0]?.id ?? "") ?? ""}, ${day(date)}`;
  const nameOf = (owner: number) => names.get([...ownerOf].find(([, index]) => index === owner)?.[0] ?? "") ?? "";

  return (
    <div className="relative min-w-0 flex-1 border-l border-line">
      {off.map(([from, to]) => (
        <div key={from} aria-hidden className="absolute inset-x-0 bg-grey/60" style={{ top: ((from - start) / SLOT_MINUTES) * ROW, height: ((to - from) / SLOT_MINUTES) * ROW }} />
      ))}
      {freeCells.map((m) => (
        <button
          key={m}
          type="button"
          onClick={(e) => onSlot(m, e.currentTarget)}
          aria-label={`Hold ${clockLabel(m)}, ${label}`}
          className="group absolute inset-x-0 flex items-start px-1.5 text-left hover:bg-mint-soft focus-visible:bg-mint-soft"
          style={{ top: ((m - start) / SLOT_MINUTES) * ROW, height: ROW }}
        >
          <span className="hidden truncate text-[11px] font-semibold leading-6 text-fg1 group-hover:inline group-focus-visible:inline">
            {shortClock(m)}
          </span>
        </button>
      ))}
      {ghost ? (
        <div
          aria-hidden
          className={`absolute inset-x-0.5 z-[6] overflow-hidden rounded-event px-2 py-0.5 text-xs font-semibold leading-4 text-on-cal shadow-raise ${colourFor(ghost.owner).fill}`}
          style={{ top: ((ghost.from - start) / SLOT_MINUTES) * ROW + 1, height: (ghost.minutes / SLOT_MINUTES) * ROW - 2 }}
        >
          New lesson
          <span className="block font-normal">{shortClock(ghost.from)}</span>
        </div>
      ) : null}
      {placed.map(({ item, from, to, lane, lanes }) => {
        const owned = item as Owned;
        const top = ((Math.max(from, start) - start) / SLOT_MINUTES) * ROW;
        const h = Math.max(20, ((Math.min(to, end) - Math.max(from, start)) / SLOT_MINUTES) * ROW - 2);
        const who = nameOf(owned.owner);
        const over = Date.parse(owned.ends_at) < now;
        return (
          <button
            key={`${owned.kind}:${owned.id ?? `${owned.starts_at}:${owned.ends_at}:${owned.title}`}:${owned.owner}`}
            type="button"
            onClick={(e) => onItem(owned, e.currentTarget)}
            title={`${owned.title}${who ? `, ${who}` : ""}`}
            aria-label={`${owned.title}${who ? ` with ${who}` : ""}, ${time(owned.starts_at)} to ${time(owned.ends_at)}, ${itemStatusLabel(owned)}`}
            className={`absolute z-[5] overflow-hidden rounded-event px-2 py-0.5 text-left hover:z-[7] ${blockLook(owned)} ${over ? "opacity-60" : ""}`}
            style={{
              top: top + 1,
              height: h,
              left: `calc(${(lane / lanes) * 100}% + 1px)`,
              width: `calc(${100 / lanes}% - 3px)`,
            }}
          >
            <span className="block truncate text-xs font-semibold leading-4">
              {owned.title}
              {h < 36 ? <span className="font-normal">, {shortClock(londonMinutes(owned.starts_at))}</span> : null}
            </span>
            {h >= 36 ? <span className="block truncate text-[11.5px] leading-4">{shortRange(owned.starts_at, owned.ends_at)}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** A month, six weeks from Monday: each day's lessons as short lines, the rest behind "more". */
function MonthGrid({
  dates,
  month,
  today,
  loading,
  entriesOf,
  nameOf,
  onDay,
  onItem,
}: {
  dates: string[];
  month: string;
  today: string;
  loading: boolean;
  entriesOf: (date: string) => Owned[];
  nameOf: (owner: number) => string;
  onDay: (date: string) => void;
  onItem: (item: Owned, date: string, el: Element) => void;
}) {
  // As many lines as a cell's height has room for; three until it is measured.
  const weeks = useRef<HTMLDivElement>(null);
  const [ROOM, setRoom] = useState(3);
  useEffect(() => {
    const el = weeks.current;
    if (!el) return;
    // A cell is a sixth of the grid: its padding and number take 40px, a line 22px.
    const fit = () => { if (el.clientHeight > 0) setRoom(Math.max(2, Math.min(8, Math.floor((el.clientHeight / 6 - 40) / 22)))); };
    fit();
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    watch?.observe(el);
    return () => watch?.disconnect();
  }, []);
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${loading ? "opacity-60 transition-opacity" : "transition-opacity"}`}>
      <div className="grid grid-cols-7 border-b border-line">
        {dates.slice(0, 7).map((date) => (
          <span key={date} className="border-l border-line py-2 text-center text-[11.5px] font-semibold text-fg2 first:border-l-0">{weekday(date)}</span>
        ))}
      </div>
      <div ref={weeks} className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
        {dates.map((date, index) => {
          const all = entriesOf(date);
          const sick = all.filter((item) => item.kind === "sick");
          const lessons = all.filter((item) => item.kind !== "sick").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
          const room = Math.max(0, ROOM - sick.length);
          const more = lessons.length - room;
          return (
            <div key={date} className={`flex min-h-0 min-w-0 flex-col gap-0.5 overflow-hidden border-line p-1 ${index < 35 ? "border-b" : ""} ${index % 7 ? "border-l" : ""} ${date.slice(0, 7) === month ? "" : "bg-paper"}`}>
              <button
                type="button"
                onClick={() => onDay(date)}
                aria-label={`Open ${day(date)}`}
                aria-current={date === today ? "date" : undefined}
                className={`mx-auto inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  date === today ? "bg-primary text-on-primary" : date.slice(0, 7) === month ? "text-fg1 hover:bg-grey" : "text-fg3 hover:bg-grey"
                }`}
              >
                {Number(date.slice(8, 10))}
              </button>
              {sick.map((item) => (
                <span key={`sick:${item.owner}`} className="truncate rounded-event bg-red-soft px-1.5 text-[11.5px] font-semibold leading-5 text-red-ink">
                  {nameOf(item.owner).split(/\s+/)[0]} off sick
                </span>
              ))}
              {lessons.slice(0, more > 0 ? Math.max(0, room - 1) : room).map((item) => (
                <button
                  key={`${item.kind}:${item.id ?? item.starts_at}:${item.owner}`}
                  type="button"
                  onClick={(e) => onItem(item, date, e.currentTarget)}
                  aria-label={`${item.title} with ${nameOf(item.owner)}, ${time(item.starts_at)} to ${time(item.ends_at)}, ${itemStatusLabel(item)}`}
                  className="flex min-w-0 items-center gap-1.5 rounded-event px-1 text-left text-[11.5px] leading-5 hover:bg-grey"
                >
                  <span aria-hidden className={`size-2 shrink-0 rounded-full ${isWaiting(item) ? `border-[1.5px] ${colourFor(item.owner).edge}` : colourFor(item.owner).fill}`} />
                  <span className="shrink-0 text-fg2">{shortClock(londonMinutes(item.starts_at))}</span>
                  <span className="truncate font-semibold">{item.title}</span>
                </button>
              ))}
              {more > 0 ? (
                <button type="button" onClick={() => onDay(date)} className="rounded-event px-1 text-left text-[11.5px] font-semibold leading-5 text-fg2 hover:bg-grey">
                  {lessons.length - Math.max(0, room - 1)} more
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Detail({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <Icon name={icon} size={20} className="mt-0.5 shrink-0 text-fg2" />
      <div className="min-w-0 flex-1 text-[15px] leading-6">{children}</div>
    </div>
  );
}

/** A lesson, opened beside itself: who, when, where and how it stands. A held time can be sent again or let go from here. */
function ItemCard({
  item,
  date,
  instructor,
  hold,
  now,
  onClose,
  onLetGo,
}: {
  item: Owned;
  date: string;
  instructor: string;
  hold: DeskHold | null;
  now: number;
  onClose: () => void;
  onLetGo: (text: string) => void;
}) {
  const [busy, setBusy] = useState<"resend" | "release" | null>(null);
  const [note, setNote] = useState<{ tone: "mint" | "red"; text: string } | null>(null);
  const [ask, confirmBox] = useConfirm();
  const colour = colourFor(item.owner);

  async function resend() {
    if (!hold) return;
    setBusy("resend");
    setNote(null);
    try {
      const sent = await call<{ texted: boolean }>(`/organisations/api/desk/holds/${encodeURIComponent(hold.id)}/resend`, { method: "POST", body: {} });
      setNote(sent.texted
        ? { tone: "mint", text: `We texted ${hold.learner_name} a new link. The old one no longer works.` }
        : { tone: "red", text: `The text to ${hold.learner_name} didn't send. Try again in a minute.` });
    } catch (e) {
      setNote({ tone: "red", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  async function letGo() {
    if (!hold) return;
    const yes = await ask({
      title: `Let go of ${hold.learner_name}'s time?`,
      body: `${hold.when_label}. The time is free again and their link stops working.`,
      yes: "Let go",
      danger: true,
    });
    if (!yes) return;
    setBusy("release");
    setNote(null);
    try {
      await call(`/organisations/api/desk/holds/${encodeURIComponent(hold.id)}`, { method: "DELETE" });
      onLetGo(`${hold.learner_name}'s time is free again.`);
    } catch (e) {
      setNote({ tone: "red", text: errorMessage(e) });
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex justify-end px-2 pt-2"><CloseButton onClick={onClose} /></div>
      <div className="space-y-4 px-6 pb-6">
        <div className="flex items-start gap-4">
          <span aria-hidden className={`mt-2 size-4 shrink-0 rounded-full ${isBusyTime(item) ? "bg-toggle-off" : isWaiting(item) ? `border-[1.5px] ${colour.edge}` : colour.fill}`} />
          <div className="min-w-0">
            <h2 className="text-[22px] leading-7">{item.title}</h2>
            <p className="mt-0.5 text-[15px] leading-6 text-fg2">{day(date)}, {time(item.starts_at)} to {time(item.ends_at)}</p>
          </div>
        </div>
        <Detail icon="user">{instructor || "Instructor"}</Detail>
        {item.pickup_label ? <Detail icon="pin">{item.pickup_label}</Detail> : null}
        {item.location ? <Detail icon="pin"><span className="break-words">{item.location}</span></Detail> : null}
        {item.notes ? <Detail icon="doc"><span className="whitespace-pre-line break-words">{item.notes}</span></Detail> : null}
        <Detail icon="info">{itemStatusLabel(item)}</Detail>
        {item.kind === "hold" && item.expires_at ? (
          <Detail icon="clock">Held until {time(item.expires_at)}, {shortDate(item.expires_at)}</Detail>
        ) : null}
        {note ? <Notice tone={note.tone} icon={note.tone === "red" ? "alert" : "check"} role={note.tone === "red" ? "alert" : "status"}>{note.text}</Notice> : null}
        {hold ? (
          <div className="flex flex-wrap gap-2 pt-1">
            <Pill small variant="secondary" icon="send" busy={busy === "resend"} disabled={busy !== null} onClick={resend}>
              {busy === "resend" ? "Sending…" : "Resend the link"}
            </Pill>
            <Pill small variant="danger" busy={busy === "release"} disabled={busy !== null} onClick={letGo}>
              {busy === "release" ? "Letting go…" : "Let go"}
            </Pill>
          </div>
        ) : item.source === "google_calendar" && item.id && Date.parse(item.ends_at) > now ? (
          // Newdryve ADR-120: the office marks it Cancelled or Rescheduled, and the change goes to Google.
          <GoogleEventActions blockId={item.id} onDone={onLetGo} />
        ) : item.kind !== "hold" ? (
          <p className="text-[13px] leading-[18px] text-fg2">
            {item.source === "google_calendar"
              ? "This is changed in the instructor's Google Calendar."
              : "Lessons are changed by the instructor or the learner in the Newdryve app."}
          </p>
        ) : null}
      </div>
      {confirmBox}
    </div>
  );
}
