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

export type CalendarView = "week" | "day";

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

/** The seven dates of the week (Monday first) holding `date`. */
export function weekOf(date: string): string[] {
  const [y, m, d] = date.split("-").map(Number);
  const monday = addDays(date, -((new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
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
 * Each instructor's lessons take one of the kit's soft tints in turn, with
 * their initials (DESIGN.md: never a new colour). The order is the roster's,
 * by name, so it stays put from page to page.
 */
export const INSTRUCTOR_TINTS = [
  { fill: "bg-mint-soft", edge: "border-mint" },
  { fill: "bg-pink-soft", edge: "border-pink-tint" },
  { fill: "bg-amber-soft", edge: "border-amber-ink" },
  { fill: "bg-map-ground", edge: "border-map-block" },
  { fill: "bg-grey2", edge: "border-toggle-off" },
] as const;

export function tintFor(index: number) {
  return INSTRUCTOR_TINTS[((index % INSTRUCTOR_TINTS.length) + INSTRUCTOR_TINTS.length) % INSTRUCTOR_TINTS.length]!;
}

/** "AS" from "Anna Smith"; one letter for one name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.length ? (words[0]![0]! + (words.length > 1 ? words[words.length - 1]![0]! : "")).toUpperCase() : "?";
}

/** Whether an item is waiting on someone (drawn dashed) rather than settled (solid). */
export function isWaiting(item: CalendarItem): boolean {
  return item.kind === "hold" || item.kind === "request" || item.status === "pending" || item.held_by_school === true;
}

/** What a lesson's status says, in words. */
export function itemStatusLabel(item: CalendarItem): string {
  if (item.kind === "hold") return "Held, waiting for the caller to confirm";
  if (item.kind === "request") return item.held_by_school ? "Waiting for the school" : "Waiting for the instructor";
  if (item.kind === "private") return "The instructor's own lesson";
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
