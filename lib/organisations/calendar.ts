/**
 * The school's calendar (Newdryve ADR-109, `GET /v1/school-desk/calendar`):
 * every instructor's days, laid out like a desktop calendar. Times are
 * London's throughout. Client-safe and pure, so the grid's sums are tested
 * on their own.
 */

import { addDays, londonDateOf } from "@/lib/organisations/format";
import type { DeskHold } from "@/lib/organisations/desk";

export type CalendarItemKind = "lesson" | "request" | "private" | "block" | "event" | "routine" | "sick" | "hold";

export interface CalendarItem {
  kind: CalendarItemKind;
  starts_at: string;
  ends_at: string;
  id: string | null;
  title: string;
  status?: string | null;
  pickup_label?: string | null;
  held_by_school?: boolean;
  /** Busy time from the instructor's Google Calendar, with the event's place and notes (Newdryve ADR-113). */
  source?: "google_calendar";
  location?: string | null;
  notes?: string | null;
  /** A time held at the desk: when the caller's link runs out. */
  expires_at?: string;
}

export interface CalendarDay {
  date: string;
  working_hours: Array<{ start: string; end: string }>;
  items: CalendarItem[];
}

export interface CalendarInstructor {
  instructor_id: string;
  name: string;
  days: CalendarDay[];
}

export interface SchoolCalendar {
  from: string;
  to: string;
  organisation: { id: string; name: string | null };
  instructors: CalendarInstructor[];
}

export type CalendarView = "day" | "week" | "month";

/** One cell of the grid is half an hour. */
export const SLOT_MINUTES = 30;
const DEFAULT_START = 7 * 60;
const DEFAULT_END = 21 * 60;

// ── London time ──────────────────────────────────────────────────────────────

const LONDON_PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function londonWall(ms: number): { y: number; m: number; d: number; hour: number; minute: number } {
  const parts = Object.fromEntries(LONDON_PARTS.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day), hour: Number(parts.hour) % 24, minute: Number(parts.minute) };
}

/** How far London is ahead of UTC at an instant, in minutes (0 or 60). */
function londonOffset(ms: number): number {
  const w = londonWall(ms);
  return Math.round((Date.UTC(w.y, w.m - 1, w.d, w.hour, w.minute) - Math.floor(ms / 60_000) * 60_000) / 60_000);
}

/** Minutes since London midnight of an instant. */
export function londonMinutes(iso: string): number {
  const w = londonWall(Date.parse(iso));
  return w.hour * 60 + w.minute;
}

/** The instant of a London wall time: `date` (YYYY-MM-DD) at `minutes` past midnight. */
export function londonInstant(date: string, minutes: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const wall = Date.UTC(y!, m! - 1, d!, 0, minutes);
  let utc = wall - londonOffset(wall) * 60_000;
  utc = wall - londonOffset(utc) * 60_000;
  return new Date(utc).toISOString();
}

/** "9:00am", "12:30pm": a grid time as the app writes times. */
export function clockLabel(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 24;
  const minute = String(minutes % 60).padStart(2, "0");
  return `${hour % 12 === 0 ? 12 : hour % 12}:${minute}${hour < 12 ? "am" : "pm"}`;
}

/** "09:30" as minutes. */
export function hhmm(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** "9am", "12pm", "2:30pm": a time down the side of the grid, and on a lesson. */
export function shortClock(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 24;
  const minute = minutes % 60;
  return `${hour % 12 === 0 ? 12 : hour % 12}${minute ? `:${String(minute).padStart(2, "0")}` : ""}${hour < 12 ? "am" : "pm"}`;
}

/** The seven dates of the week (Monday first) holding `date`. */
export function weekOf(date: string): string[] {
  const [y, m, d] = date.split("-").map(Number);
  const monday = addDays(date, -((new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** The six weeks (Monday first) a month's page shows: 42 dates around `date`'s month. */
export function monthOf(date: string): string[] {
  const first = weekOf(`${date.slice(0, 7)}-01`)[0]!;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

/** The first of the month `months` away from `date`'s. */
export function addMonths(date: string, months: number): string {
  const [y, m] = date.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1 + months, 1)).toISOString().slice(0, 10);
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "December 2026" from a date in it. */
export function monthLabel(date: string): string {
  return `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
}

/** "Wednesday 16 December" from a date. */
export function fullDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${WEEKDAY_NAMES[new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]} ${d} ${MONTH_NAMES[m! - 1]}`;
}

/**
 * What the top of the calendar says, as a desktop calendar does: the month
 * ("December 2026"), two when a week runs over ("Dec 2026 to Jan 2027"), or
 * the day ("Wednesday 16 December 2026").
 */
export function titleFor(view: CalendarView, anchor: string): string {
  if (view === "day") return `${fullDay(anchor)} ${anchor.slice(0, 4)}`;
  if (view === "month") return monthLabel(anchor);
  const week = weekOf(anchor);
  const first = week[0]!;
  const last = week[6]!;
  if (first.slice(0, 7) === last.slice(0, 7)) return monthLabel(first);
  const short = (date: string) => MONTH_SHORT[Number(date.slice(5, 7)) - 1];
  return first.slice(0, 4) === last.slice(0, 4)
    ? `${short(first)} to ${short(last)} ${last.slice(0, 4)}`
    : `${short(first)} ${first.slice(0, 4)} to ${short(last)} ${last.slice(0, 4)}`;
}

/** The dates a view shows. */
export function datesFor(view: CalendarView, anchor: string): string[] {
  return view === "week" ? weekOf(anchor) : view === "month" ? monthOf(anchor) : [anchor];
}

/** The day to show after stepping a view on (1) or back (-1). */
export function stepAnchor(view: CalendarView, anchor: string, direction: 1 | -1): string {
  return view === "month" ? addMonths(anchor, direction) : addDays(anchor, direction * (view === "week" ? 7 : 1));
}

/** Several loads of days joined into one calendar, in date order. */
export function joinCalendars(parts: SchoolCalendar[]): SchoolCalendar {
  const sorted = [...parts].sort((a, b) => a.from.localeCompare(b.from));
  const first = sorted[0]!;
  const byId = new Map<string, CalendarInstructor>();
  for (const part of sorted) {
    for (const instructor of part.instructors) {
      const have = byId.get(instructor.instructor_id);
      if (have) have.days = [...have.days, ...instructor.days];
      else byId.set(instructor.instructor_id, { ...instructor, days: [...instructor.days] });
    }
  }
  return { ...first, to: sorted[sorted.length - 1]!.to, instructors: [...byId.values()] };
}

// ── What the grid shows ──────────────────────────────────────────────────────

/** A desk hold, drawn where it sits: dashed, "Held for …". */
export function holdItem(hold: DeskHold): CalendarItem {
  return {
    kind: "hold",
    id: hold.id,
    starts_at: hold.starts_at,
    ends_at: hold.ends_at,
    title: `Held for ${hold.learner_name}`,
    status: "held",
    expires_at: hold.expires_at,
  };
}

/** One instructor's day with the school's live holds for it added. */
export function dayWithHolds(instructorId: string, day: CalendarDay, holds: DeskHold[]): CalendarDay {
  const mine = holds.filter((h) => h.status === "held" && h.instructor_id === instructorId && londonDateOf(h.starts_at) === day.date);
  return mine.length ? { ...day, items: [...day.items, ...mine.map(holdItem)] } : day;
}

/** The hours the grid runs over: 7am to 9pm, or wider for anyone working or booked outside them. */
export function gridHours(days: CalendarDay[]): { start: number; end: number } {
  let start = DEFAULT_START;
  let end = DEFAULT_END;
  for (const day of days) {
    for (const span of day.working_hours) {
      start = Math.min(start, hhmm(span.start));
      end = Math.max(end, hhmm(span.end));
    }
    for (const item of day.items) {
      if (item.kind === "sick") continue;
      const from = londonDateOf(item.starts_at) === day.date ? londonMinutes(item.starts_at) : 0;
      const to = londonDateOf(item.ends_at) === day.date ? londonMinutes(item.ends_at) : 24 * 60;
      start = Math.min(start, from);
      end = Math.max(end, to);
    }
  }
  return { start: Math.max(0, Math.floor(start / 60) * 60), end: Math.min(24 * 60, Math.ceil(end / 60) * 60) };
}

export interface PlacedItem {
  item: CalendarItem;
  /** Minutes past midnight, clipped to the day. */
  from: number;
  to: number;
  /** Side by side when items overlap: which lane, of how many. */
  lane: number;
  lanes: number;
}

/**
 * Where each timed item of a day goes: clipped to the day, and items that
 * overlap share the width in lanes, as a desktop calendar does. A sick day is
 * not placed (it is drawn across the whole day instead).
 */
export function placeItems(day: CalendarDay): PlacedItem[] {
  const timed = day.items
    .filter((item) => item.kind !== "sick")
    .map((item) => ({
      item,
      from: londonDateOf(item.starts_at) === day.date ? londonMinutes(item.starts_at) : 0,
      to: londonDateOf(item.ends_at) === day.date ? londonMinutes(item.ends_at) : 24 * 60,
    }))
    .map((p) => ({ ...p, to: Math.max(p.to, p.from + 15) }))
    .sort((a, b) => a.from - b.from || b.to - a.to);

  const placed: PlacedItem[] = [];
  let cluster: PlacedItem[] = [];
  let clusterEnd = -1;
  const close = () => {
    const lanes = Math.max(1, ...cluster.map((p) => p.lane + 1));
    for (const p of cluster) p.lanes = lanes;
    placed.push(...cluster);
    cluster = [];
  };
  for (const p of timed) {
    if (cluster.length && p.from >= clusterEnd) close();
    const busy = new Set(cluster.filter((c) => c.to > p.from).map((c) => c.lane));
    let lane = 0;
    while (busy.has(lane)) lane += 1;
    cluster.push({ ...p, lane, lanes: 1 });
    clusterEnd = Math.max(clusterEnd, p.to);
  }
  if (cluster.length) close();
  return placed;
}

/** Whether the day is a sick day for the instructor. */
export function isSickDay(day: CalendarDay): boolean {
  return day.items.some((item) => item.kind === "sick");
}

/**
 * Whether a half hour can be clicked to hold a time: inside the instructor's
 * working hours, still to come, on a day they are not off sick, and clear of
 * every lesson, request, hold, block and event. The API checks again when the
 * time is held (the lesson's length, travel, the hold cut-off).
 */
export function isFreeSlot(day: CalendarDay, minutes: number, now: number): boolean {
  if (isSickDay(day)) return false;
  const inside = day.working_hours.some((span) => hhmm(span.start) <= minutes && minutes + SLOT_MINUTES <= hhmm(span.end));
  if (!inside) return false;
  const start = Date.parse(londonInstant(day.date, minutes));
  if (start <= now) return false;
  const end = start + SLOT_MINUTES * 60_000;
  return !day.items.some((item) => item.kind !== "sick" && Date.parse(item.starts_at) < end && Date.parse(item.ends_at) > start);
}

/** Whether a half hour is outside the instructor's working hours (shaded grey). */
export function isOffHours(day: CalendarDay, minutes: number): boolean {
  return !day.working_hours.some((span) => hhmm(span.start) <= minutes && minutes + SLOT_MINUTES <= hhmm(span.end));
}

// ── Instructors' colours ─────────────────────────────────────────────────────

/**
 * Each instructor has one strong colour, as each calendar does in a desktop
 * calendar (the owner's decision of 15 Dec 2026): a booked lesson is filled
 * with it, one still waiting is outlined in it. The order is the roster's, by
 * name, so a colour stays with its instructor from page to page. The colours
 * are tokens (app/organisations/portal.css), dark enough for white text.
 */
export const INSTRUCTOR_COLOURS = [
  { fill: "bg-cal-1", edge: "border-cal-1", ink: "text-cal-1", token: "var(--nd-cal-1)" },
  { fill: "bg-cal-2", edge: "border-cal-2", ink: "text-cal-2", token: "var(--nd-cal-2)" },
  { fill: "bg-cal-3", edge: "border-cal-3", ink: "text-cal-3", token: "var(--nd-cal-3)" },
  { fill: "bg-cal-4", edge: "border-cal-4", ink: "text-cal-4", token: "var(--nd-cal-4)" },
  { fill: "bg-cal-5", edge: "border-cal-5", ink: "text-cal-5", token: "var(--nd-cal-5)" },
  { fill: "bg-cal-6", edge: "border-cal-6", ink: "text-cal-6", token: "var(--nd-cal-6)" },
  { fill: "bg-cal-7", edge: "border-cal-7", ink: "text-cal-7", token: "var(--nd-cal-7)" },
  { fill: "bg-cal-8", edge: "border-cal-8", ink: "text-cal-8", token: "var(--nd-cal-8)" },
] as const;

export function colourFor(index: number) {
  return INSTRUCTOR_COLOURS[((index % INSTRUCTOR_COLOURS.length) + INSTRUCTOR_COLOURS.length) % INSTRUCTOR_COLOURS.length]!;
}

/** "AS" from "Anna Smith"; one letter for one name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.length ? (words[0]![0]! + (words.length > 1 ? words[words.length - 1]![0]! : "")).toUpperCase() : "?";
}

/** Whether an item is waiting on someone (drawn outlined) rather than settled (filled). */
export function isWaiting(item: CalendarItem): boolean {
  return item.kind === "hold" || item.kind === "request" || item.status === "pending" || item.held_by_school === true;
}

/** Whether an item is the instructor's own time rather than a lesson through the school (drawn grey). */
export function isBusyTime(item: CalendarItem): boolean {
  return item.kind === "block" || item.kind === "event" || item.kind === "routine" || item.kind === "private";
}

/** "10 to 11am", "9:30 to 11am", "11am to 12pm": a lesson's hours, short. */
export function shortRange(startsAt: string, endsAt: string): string {
  const from = londonMinutes(startsAt);
  const to = londonMinutes(endsAt);
  const start = shortClock(from);
  const end = shortClock(to);
  return from < 720 === to < 720 ? `${start.slice(0, -2)} to ${end}` : `${start} to ${end}`;
}

/** What a lesson's status says, in words. */
export function itemStatusLabel(item: CalendarItem): string {
  if (item.kind === "hold") return "Held, waiting for the caller to confirm";
  if (item.kind === "request") return item.held_by_school ? "Waiting for the school" : "Waiting for the instructor";
  if (item.kind === "private") return "The instructor's own lesson";
  if (item.source === "google_calendar") return "From Google Calendar";
  if (item.kind === "block" || item.kind === "event" || item.kind === "routine") return "Busy";
  switch (item.status) {
    case "confirmed":
      return "Confirmed";
    case "pending":
      return "Waiting for the instructor";
    case "completed":
      return "Taught";
    case "no_show":
      return "No-show";
    default:
      return item.status ? item.status.replace(/_/g, " ") : "Booked";
  }
}

/** The calendar's address: view, start day and any instructors hidden. */
export function calendarHref(view: CalendarView, date: string, hidden: string[]): string {
  const params = new URLSearchParams({ view, date });
  if (hidden.length) params.set("hide", hidden.join(","));
  return `/organisations/calendar?${params.toString()}`;
}
