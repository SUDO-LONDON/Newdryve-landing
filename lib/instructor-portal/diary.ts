/**
 * The instructor's own diary (`GET /v1/admin/diary`) as the portal draws it:
 * the same colours as the app's calendar. Client-safe and pure.
 */

import type { CalendarDay, CalendarItem } from "@/lib/organisations/calendar";
import { addDays } from "@/lib/organisations/format";

export interface DiaryItem extends CalendarItem {
  price_pence?: number | null;
  /** Paid with the learner's hours: the price is £0, which is not "free". */
  paid_with_hours?: boolean;
  /** A time offered to one of their learners, not booked yet. */
  offered?: boolean;
  /** What an event from their Google Calendar says (Newdryve ADR-129). */
  google?: { location: string | null; notes: string | null };
  reschedule?: { new_starts_at: string; new_ends_at: string; offered?: boolean } | null;
}
export interface DiaryDay extends CalendarDay {
  items: DiaryItem[];
}
export interface Diary {
  from: string;
  to: string;
  days: DiaryDay[];
}

const CHUNK = 31;
/** The longest run the portal asks for: a month's page of six weeks. */
export const MAX_DAYS = 42;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export function isDate(value: string | null | undefined): value is string {
  if (!value || !DATE.test(value)) return false;
  const at = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(at) && new Date(at).toISOString().slice(0, 10) === value;
}

/** A run of dates in the pieces the API takes, or none when it isn't a run the portal shows. */
export function diaryChunks(from: string, to: string): Array<[string, string]> {
  if (!isDate(from) || !isDate(to) || to < from || to > addDays(from, MAX_DAYS - 1)) return [];
  const out: Array<[string, string]> = [];
  for (let at = from; at <= to; at = addDays(at, CHUNK)) {
    const end = addDays(at, CHUNK - 1);
    out.push([at, end < to ? end : to]);
  }
  return out;
}

export type Look = "lesson" | "private" | "waiting" | "event" | "busy";

/** What an item is drawn as: the app's lesson, private lesson, request, event and busy time. */
export function lookOf(item: DiaryItem): Look {
  if (item.offered || item.kind === "request" || item.kind === "hold" || item.status === "pending") return "waiting";
  if (item.kind === "lesson") return "lesson";
  if (item.kind === "private") return "private";
  if (item.kind === "event") return "event";
  return "busy";
}

/** "Ann" from "Ann (private)": the calendar's colour says the rest. */
export function titleOf(item: DiaryItem): string {
  return item.kind === "private" ? item.title.replace(/ \(private\)$/, "") : item.title;
}

export function statusOf(item: DiaryItem): string {
  if (item.offered) return "Offered, not booked yet";
  if (item.kind === "request") return "Request, waiting for you";
  if (item.kind === "private") return item.status === "completed" ? "Private lesson, taught" : "Private lesson";
  if (item.kind === "lesson") return item.status === "completed" ? "Taught" : item.status === "in_progress" ? "In progress" : "Booked";
  if (item.source === "google_calendar") return "From your Google Calendar";
  return "Busy";
}

/** Whether an item is a lesson with someone, booked or asked for. */
export function isLesson(item: DiaryItem): boolean {
  return item.kind === "lesson" || item.kind === "request" || item.kind === "private";
}

export interface MonthTally {
  lessons: number;
  minutes: number;
  requests: number;
}
/** Lessons and hours in a run of days. Requests are counted apart: they aren't booked. */
export function tally(days: DiaryDay[]): MonthTally {
  const out: MonthTally = { lessons: 0, minutes: 0, requests: 0 };
  for (const item of days.flatMap((day) => day.items)) {
    if (item.kind === "request") out.requests += 1;
    else if (isLesson(item)) {
      out.lessons += 1;
      out.minutes += Math.max(0, Math.round((Date.parse(item.ends_at) - Date.parse(item.starts_at)) / 60_000));
    }
  }
  return out;
}
