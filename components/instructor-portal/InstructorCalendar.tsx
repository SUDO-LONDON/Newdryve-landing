"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import MiniMonth from "@/components/organisations/MiniMonth";
import { anchorOf, CloseButton, Icon, IconButton, Notice, overlayOpen, Pill, Popover, Segmented, type Anchor, type IconName } from "@/components/organisations/ui";
import { lookOf, statusOf, titleOf, type Diary, type DiaryDay, type DiaryItem, type Look } from "@/lib/instructor-portal/diary";
import { call, errorMessage } from "@/lib/organisations/call";
import {
  datesFor, fullDay, gridHours, isOffHours, isSickDay, londonMinutes, placeItems, shortClock, shortRange, SLOT_MINUTES, stepAnchor, titleFor,
  type CalendarView,
} from "@/lib/organisations/calendar";
import { day, gbp, londonDateOf, time } from "@/lib/organisations/format";

/** Half an hour, in pixels: an hour is 48, as a desktop calendar's. */
const ROW = 24;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const VIEWS: Array<{ value: CalendarView; label: string }> = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

/** The app's own calendar colours. */
const LOOKS: Record<Look, { block: string; label: string }> = {
  lesson: { block: "border-mint bg-mint text-on-tint", label: "Lesson" },
  private: { block: "border-primary bg-primary text-on-primary", label: "Private lesson" },
  waiting: { block: "border-dashed border-fg1 bg-card text-fg1", label: "Not booked yet" },
  event: { block: "border-pink-tint bg-pink-tint text-on-tint", label: "Event" },
  busy: { block: "border-grey2 bg-grey2 text-fg2", label: "Busy" },
};

const px = (minutes: number) => (minutes / SLOT_MINUTES) * ROW;
const keyOf = (item: DiaryItem) => `${item.kind}:${item.id ?? item.title}:${item.starts_at}`;

/**
 * The instructor's own calendar, laid out as Google Calendar is: Today, the
 * arrows and the month on the left, Day, Week and Month on the right, a small
 * month at the side. Read only: lessons are changed in the app or on WhatsApp.
 */
export default function InstructorCalendar({ initial, view: startView, date: startDate, viewChosen, now: serverNow }: {
  initial: Diary;
  view: CalendarView;
  date: string;
  /** The view came from the address; otherwise a phone opens on one day. */
  viewChosen: boolean;
  now: number;
}) {
  const [view, setView] = useState(startView);
  const [anchor, setAnchor] = useState(startDate);
  const [days, setDays] = useState(() => new Map(initial.days.map((d) => [d.date, d])));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(serverNow);
  const [open, setOpen] = useState<{ item: DiaryItem; anchor: Anchor } | null>(null);
  const asked = useRef(0);
  const today = londonDateOf(new Date(now).toISOString());
  const dates = datesFor(view, anchor);

  const load = useCallback(async (nextView: CalendarView, nextAnchor: string) => {
    const run = datesFor(nextView, nextAnchor);
    const mine = ++asked.current;
    setLoading(true);
    setError(null);
    try {
      const diary = await call<Diary>(`/instructors/portal/api/diary?from=${run[0]}&to=${run[run.length - 1]}`);
      setDays((have) => new Map([...have, ...diary.days.map((d) => [d.date, d] as const)]));
    } catch (e) {
      if (mine === asked.current) setError(errorMessage(e));
    } finally {
      if (mine === asked.current) setLoading(false);
    }
  }, []);

  const go = useCallback((nextView: CalendarView, nextAnchor: string) => {
    setOpen(null);
    setView(nextView);
    setAnchor(nextAnchor);
    window.history.replaceState(null, "", `/instructors/portal?view=${nextView}&date=${nextAnchor}`);
    void load(nextView, nextAnchor);
  }, [load]);

  useEffect(() => {
    // A phone has room for one day. The day is already loaded with its week.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the width is known only in the browser
    if (!viewChosen && window.matchMedia("(max-width: 639px)").matches) setView("day");
  }, [viewChosen]);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible") { setNow(Date.now()); void load(view, anchor); } };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [load, view, anchor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || overlayOpen()) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, select, textarea, [role=radiogroup]")) return;
      const key = e.key.toLowerCase();
      if (key === "t") go(view, today);
      else if (key === "d") go("day", anchor);
      else if (key === "w") go("week", anchor);
      else if (key === "m") go("month", anchor);
      else if (key === "j" || key === "arrowright") go(view, stepAnchor(view, anchor, 1));
      else if (key === "k" || key === "arrowleft") go(view, stepAnchor(view, anchor, -1));
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, view, anchor, today]);

  const shown = dates.map((date) => days.get(date) ?? { date, working_hours: [], items: [] });
  const missing = dates.some((date) => !days.has(date));
  const openItem = (item: DiaryItem, el: Element) => setOpen({ item, anchor: anchorOf(el) });

  return (
    <main className="flex h-[calc(100dvh-4rem)] flex-col px-2 pb-[4.5rem] sm:px-4 lg:pb-4">
      <h1 className="sr-only">Calendar</h1>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 py-2 sm:gap-x-2">
        <Pill small variant="outline" onClick={() => go(view, today)}>Today</Pill>
        <IconButton tone="plain" icon="back" label={`Earlier ${view}`} onClick={() => go(view, stepAnchor(view, anchor, -1))} />
        <IconButton tone="plain" icon="chevron" label={`Later ${view}`} onClick={() => go(view, stepAnchor(view, anchor, 1))} />
        <p aria-live="polite" className="min-w-0 flex-1 truncate px-1 font-heading text-lg sm:text-[22px]">{titleFor(view, anchor)}</p>
        <Segmented label="View" options={VIEWS} value={view} onChange={(next) => go(next, anchor)} />
      </div>
      {error ? (
        <Notice tone="red" icon="alert" className="mb-2">
          {error} <button type="button" className="min-h-6 font-semibold underline underline-offset-4" onClick={() => void load(view, anchor)}>Try again</button>
        </Notice>
      ) : null}
      <div className="flex min-h-0 flex-1 gap-4">
        <aside className="hidden w-60 shrink-0 overflow-y-auto pt-2 lg:block">
          <MiniMonth key={anchor.slice(0, 7)} anchor={anchor} today={today} shown={view === "month" ? [] : dates} onPick={(date) => go(view, date)} />
          <ul aria-label="What the colours mean" className="mt-6 space-y-2.5 px-2 text-sm">
            {(Object.keys(LOOKS) as Look[]).map((look) => (
              <li key={look} className="flex items-center gap-3">
                <span aria-hidden className={`size-4 shrink-0 rounded-full border-[1.5px] ${LOOKS[look].block}`} />
                {LOOKS[look].label}
              </li>
            ))}
          </ul>
          <p className="mt-6 px-2 text-[13px] leading-[18px] text-fg2">To change a lesson, use the Newdryve app or message the WhatsApp assistant.</p>
        </aside>
        <div aria-busy={loading} className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-tile border border-line bg-card transition-opacity ${loading && missing ? "opacity-60" : ""}`}>
          {view === "month"
            ? <MonthGrid days={shown} month={anchor.slice(0, 7)} today={today} now={now} onDay={(date) => go("day", date)} onItem={openItem} />
            : <TimeGrid key={view} days={shown} today={today} now={now} onDay={(date) => go("day", date)} onItem={openItem} />}
        </div>
      </div>
      {open ? (
        <Popover anchor={open.anchor} label={titleOf(open.item)} onClose={() => setOpen(null)}>
          <ItemCard item={open.item} onClose={() => setOpen(null)} />
        </Popover>
      ) : null}
    </main>
  );
}

function DayNumber({ date, today, large = false, muted = false, onOpen }: { date: string; today: string; large?: boolean; muted?: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${day(date)}`}
      aria-current={date === today ? "date" : undefined}
      className={`inline-flex shrink-0 items-center justify-center rounded-full leading-none ${large ? "size-9 text-lg sm:size-11 sm:text-2xl" : "size-7 text-xs font-semibold"} ${
        date === today ? "bg-primary text-on-primary" : muted ? "text-fg3 hover:bg-grey" : "text-fg1 hover:bg-grey"
      }`}
    >
      {Number(date.slice(8, 10))}
    </button>
  );
}

const OffSick = () => <span className="w-full truncate rounded-event bg-red-soft px-1 text-center text-[11.5px] font-semibold leading-5 text-red-ink">Off sick</span>;

function TimeGrid({ days, today, now, onDay, onItem }: { days: DiaryDay[]; today: string; now: number; onDay: (date: string) => void; onItem: (item: DiaryItem, el: Element) => void }) {
  const { start, end } = gridHours(days);
  const scroller = useRef<HTMLDivElement>(null);
  const nowAt = londonMinutes(new Date(now).toISOString());
  const showsToday = days.some((d) => d.date === today);
  // Opens near the time it is now, or the first thing in view.
  const first = useRef(showsToday ? nowAt - 60 : Math.min(...days.flatMap((d) => d.items.filter((i) => i.kind !== "sick").map((i) => londonMinutes(i.starts_at))), 9 * 60) - 30);
  useEffect(() => { scroller.current?.scrollTo({ top: Math.max(0, px(first.current - start)) }); }, [start]);
  const hoursShown = Array.from({ length: (end - start) / 60 }, (_, i) => start + i * 60);
  return (
    <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
      <div className="sticky top-0 z-20 flex border-b border-line bg-card">
        <div className="w-12 shrink-0 sm:w-16" />
        {days.map((d) => (
          <div key={d.date} className="flex min-w-0 flex-1 flex-col items-center gap-0.5 border-l border-line px-0.5 py-1.5">
            <span className={`text-[11.5px] font-semibold ${d.date === today ? "text-fg1" : "text-fg2"}`}>{day(d.date).slice(0, 3)}</span>
            <DayNumber large date={d.date} today={today} onOpen={() => onDay(d.date)} />
            {isSickDay(d) ? <OffSick /> : null}
          </div>
        ))}
      </div>
      <div className="relative flex" style={{ height: px(end - start) }}>
        <div className="relative w-12 shrink-0 sm:w-16">
          {hoursShown.slice(1).map((m) => <span key={m} className="absolute right-2 -translate-y-1/2 text-[11.5px] text-fg2" style={{ top: px(m - start) }}>{shortClock(m)}</span>)}
        </div>
        <div className="relative flex min-w-0 flex-1">
          {hoursShown.slice(1).map((m) => <span key={m} aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ top: px(m - start) }} />)}
          {days.map((d) => (
            <DayColumn key={d.date} day={d} narrow={days.length > 1} start={start} end={end} now={now} onItem={onItem} />
          ))}
          {showsToday && nowAt >= start && nowAt <= end ? (
            <span
              aria-hidden
              className="pointer-events-none absolute z-10 h-0.5 bg-red-ink before:absolute before:-left-1 before:-top-[5px] before:size-3 before:rounded-full before:bg-red-ink"
              style={{ top: px(nowAt - start) - 1, left: `${(days.findIndex((d) => d.date === today) / days.length) * 100}%`, width: `${100 / days.length}%` }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DayColumn({ day: d, narrow, start, end, now, onItem }: { day: DiaryDay; /** One of seven: on a phone only the name fits, over as many lines as it needs. */ narrow: boolean; start: number; end: number; now: number; onItem: (item: DiaryItem, el: Element) => void }) {
  const cells = Array.from({ length: (end - start) / SLOT_MINUTES }, (_, i) => start + i * SLOT_MINUTES);
  const sick = isSickDay(d);
  return (
    <div className="relative min-w-0 flex-1 border-l border-line">
      {cells.filter((m) => sick || isOffHours(d, m)).map((m) => <div key={m} aria-hidden className="absolute inset-x-0 bg-grey/60" style={{ top: px(m - start), height: ROW }} />)}
      {placeItems(d).map(({ item: placed, from, to, lane, lanes }) => {
        const item = placed as DiaryItem;
        const height = Math.max(20, px(to - from) - 2);
        const title = titleOf(item);
        return (
          <button
            key={keyOf(item)}
            type="button"
            onClick={(e) => onItem(item, e.currentTarget)}
            aria-label={`${title}, ${time(item.starts_at)} to ${time(item.ends_at)}, ${statusOf(item)}`}
            className={`absolute z-[5] overflow-hidden rounded-event border-[1.5px] text-left hover:z-[7] ${narrow ? "px-0.5 sm:px-1.5" : "px-1.5"} ${LOOKS[lookOf(item)].block} ${Date.parse(item.ends_at) < now ? "opacity-75" : ""}`}
            style={{ top: px(from - start) + 1, height, left: `calc(${(lane / lanes) * 100}% + 1px)`, width: `calc(${100 / lanes}% - 3px)` }}
          >
            <span className="flex h-full flex-col overflow-hidden">
              <span className={`text-xs font-semibold leading-4 ${narrow ? "max-sm:text-[11px] max-sm:[overflow-wrap:anywhere] sm:truncate" : "truncate"}`}>{title}{height < 36 ? <span className="font-normal">, {shortClock(londonMinutes(item.starts_at))}</span> : null}</span>
              {height >= 36 ? <span className={`truncate text-[11.5px] leading-4 ${narrow ? "max-sm:hidden" : ""}`}>{shortRange(item.starts_at, item.ends_at)}</span> : null}
              {height >= 54 && item.pickup_label ? <span className={`truncate text-[11.5px] leading-4 ${narrow ? "max-sm:hidden" : ""}`}>{item.pickup_label}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function MonthGrid({ days, month, today, now, onDay, onItem }: { days: DiaryDay[]; month: string; today: string; now: number; onDay: (date: string) => void; onItem: (item: DiaryItem, el: Element) => void }) {
  // As many lines as a day's box has room for.
  const grid = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(3);
  useEffect(() => {
    const el = grid.current;
    if (!el || typeof ResizeObserver !== "function") return;
    const watch = new ResizeObserver(() => setRoom(Math.max(1, Math.min(8, Math.floor((el.clientHeight / 6 - 38) / 22)))));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <>
      <div className="grid grid-cols-7 border-b border-line">
        {WEEKDAYS.map((name) => <span key={name} className="py-2 text-center text-[11.5px] font-semibold text-fg2">{name}</span>)}
      </div>
      <div ref={grid} className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
        {days.map((d, index) => {
          const items = d.items.filter((i) => i.kind !== "sick" && i.kind !== "routine").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
          const lines = isSickDay(d) ? Math.max(0, room - 1) : room;
          const seen = items.length > lines ? Math.max(0, lines - 1) : lines;
          return (
            <div key={d.date} className={`flex min-h-0 min-w-0 flex-col gap-0.5 overflow-hidden border-line p-0.5 sm:p-1 ${index < 35 ? "border-b" : ""} ${index % 7 ? "border-l" : ""} ${d.date.slice(0, 7) === month ? "" : "bg-paper"}`}>
              <span className="flex justify-center"><DayNumber date={d.date} today={today} muted={d.date.slice(0, 7) !== month} onOpen={() => onDay(d.date)} /></span>
              {isSickDay(d) ? <OffSick /> : null}
              {items.slice(0, seen).map((item) => (
                <button
                  key={keyOf(item)}
                  type="button"
                  onClick={(e) => onItem(item, e.currentTarget)}
                  aria-label={`${titleOf(item)}, ${time(item.starts_at)} to ${time(item.ends_at)}, ${statusOf(item)}`}
                  className={`flex h-5 min-w-0 shrink-0 items-center gap-1 rounded-event border-[1.5px] px-1 text-left text-[11.5px] leading-none ${LOOKS[lookOf(item)].block} ${Date.parse(item.ends_at) < now ? "opacity-75" : ""}`}
                >
                  <span className="hidden shrink-0 sm:inline">{shortClock(londonMinutes(item.starts_at))}</span>
                  <span className="truncate font-semibold leading-4">{titleOf(item)}</span>
                </button>
              ))}
              {items.length > seen ? (
                <button type="button" onClick={() => onDay(d.date)} aria-label={`${items.length - seen} more on ${day(d.date)}`} className="h-5 shrink-0 truncate rounded-event px-1 text-left text-[11.5px] font-semibold leading-5 text-fg2 hover:bg-grey">
                  {items.length - seen} more
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Detail({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return <p className="flex items-start gap-4 text-[15px] leading-6"><Icon name={icon} size={20} className="mt-0.5 shrink-0 text-fg2" /><span className="min-w-0 flex-1 break-words">{children}</span></p>;
}

function ItemCard({ item, onClose }: { item: DiaryItem; onClose: () => void }) {
  return (
    <div>
      <div className="flex justify-end px-2 pt-2"><CloseButton onClick={onClose} /></div>
      <div className="space-y-4 px-6 pb-6">
        <div className="flex items-start gap-4">
          <span aria-hidden className={`mt-1.5 size-5 shrink-0 rounded-full border-[1.5px] ${LOOKS[lookOf(item)].block}`} />
          <div className="min-w-0">
            <h2 className="text-[22px] leading-7">{titleOf(item)}</h2>
            <p className="mt-0.5 text-[15px] leading-6 text-fg2">{fullDay(londonDateOf(item.starts_at))}, {time(item.starts_at)} to {time(item.ends_at)}</p>
          </div>
        </div>
        <Detail icon="info">{statusOf(item)}</Detail>
        {item.pickup_label ? <Detail icon="pin">{item.pickup_label}</Detail> : null}
        {item.google?.location ? <Detail icon="pin">{item.google.location}</Detail> : null}
        {item.google?.notes ? <Detail icon="doc"><span className="whitespace-pre-line">{item.google.notes}</span></Detail> : null}
        {item.paid_with_hours ? <Detail icon="card">Paid with hours</Detail> : item.price_pence ? <Detail icon="card">{gbp(item.price_pence)}</Detail> : null}
        {item.reschedule ? (
          <Detail icon="sync">{item.reschedule.offered ? "You offered to move it to" : "They asked to move it to"} {day(londonDateOf(item.reschedule.new_starts_at))}, {time(item.reschedule.new_starts_at)}</Detail>
        ) : null}
      </div>
    </div>
  );
}
