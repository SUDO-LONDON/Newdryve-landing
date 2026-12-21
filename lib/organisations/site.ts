/**
 * The school's own website, as the portal's Website page edits it: the
 * prices, event dates and postcode areas the site reads from the API
 * (`GET`/`PUT /v1/school-desk/site`). The site owns the structure (which
 * lists, rows, columns, events and areas exist); a school admin changes only
 * the values. The checks here are the API's own, so most mistakes are caught
 * before saving. Client-safe.
 */

import { londonDateOf, time } from "@/lib/organisations/format";

export interface SitePriceColumn {
  id: string;
  label: string;
}
export interface SitePriceRow {
  id: string;
  label: string;
  /** Pence by column id; null is "not offered". */
  prices: Record<string, number | null>;
}
export interface SitePriceList {
  id: string;
  title: string;
  note?: string;
  /**
   * The list's name on the website, where a page lets people pick between
   * lists. The school edits it; empty shows no name. Absent: the site shows
   * none, and the page offers no box for it.
   */
  label?: string;
  columns: SitePriceColumn[];
  rows: SitePriceRow[];
}
export interface SiteEventDate {
  /** YYYY-MM-DD. */
  date: string;
  /** The start times the event runs at on this date: some of the event's `times`. */
  times: string[];
}
export interface SiteEvent {
  id: string;
  title: string;
  note?: string;
  /** Every start time the event can run at, HH:MM. */
  times: string[];
  dates: SiteEventDate[];
}
export interface SiteArea {
  id: string;
  title: string;
  note?: string;
  postcodes: string[];
}
export interface SiteContent {
  version: 1;
  priceLists: SitePriceList[];
  events: SiteEvent[];
  areas: SiteArea[];
}
export interface SchoolSite {
  key: string;
  url: string | null;
  content: SiteContent;
  updated_at: string;
  updated_by: { name: string } | null;
}
export interface SiteResponse {
  site: SchoolSite | null;
}

/** The API's limits. */
export const SITE_PRICE_MAX_PENCE = 10_000_000;
export const SITE_DATES_MAX = 200;
export const SITE_POSTCODES_MAX = 400;
export const SITE_LABEL_MAX = 40;

// ── Prices ───────────────────────────────────────────────────────────────────

export type PoundsResult = { ok: true; pence: number | null } | { ok: false; error: string };

/**
 * What an owner types in a price box: "40", "40.5", "£40.50", "1,200". Blank
 * is "not offered" (null). Worked out in whole pence, never through a float.
 */
export function parsePounds(text: string): PoundsResult {
  const cleaned = text.replace(/[£\s,]/g, "");
  if (!cleaned) return { ok: true, pence: null };
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match || (!match[1] && !match[2])) return { ok: false, error: "Type a price in pounds, like 40 or 40.50." };
  if ((match[1] ?? "").length > 9) return { ok: false, error: "That price is too high." };
  const pence = Number(match[1] || "0") * 100 + Number((match[2] ?? "").padEnd(2, "0") || "0");
  if (pence > SITE_PRICE_MAX_PENCE) return { ok: false, error: "That price is too high." };
  return { ok: true, pence };
}

/** A price as its box shows it: "£40.00", "£1,200.50", or nothing for "not offered". */
export function poundsText(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "";
  const whole = String(Math.floor(pence / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `£${whole}.${String(pence % 100).padStart(2, "0")}`;
}

// ── Postcodes ────────────────────────────────────────────────────────────────

const OUTWARD = /^[A-Z]{1,2}[0-9][0-9A-Z]?$/;

/** NR2 before NR10, NR before PE, EC1 before EC1A. */
export function comparePostcodes(a: string, b: string): number {
  const parts = (code: string) => {
    const match = /^([A-Z]*)(\d*)(.*)$/.exec(code)!;
    return { letters: match[1]!, digits: Number(match[2] || "0"), rest: match[3]! };
  };
  const x = parts(a);
  const y = parts(b);
  if (x.letters !== y.letters) return x.letters < y.letters ? -1 : 1;
  if (x.digits !== y.digits) return x.digits - y.digits;
  if (x.rest !== y.rest) return x.rest < y.rest ? -1 : 1;
  return 0;
}

export function sortPostcodes(codes: string[]): string[] {
  return [...codes].sort(comparePostcodes);
}

/**
 * What an owner types to add districts: one or several, separated by commas
 * or spaces, in any case. `valid` are outward codes (the first half of a
 * postcode), each once, in natural order; `invalid` is everything else, as typed.
 */
export function parsePostcodes(text: string): { valid: string[]; invalid: string[] } {
  const valid = new Set<string>();
  const invalid: string[] = [];
  for (const piece of text.split(/[\s,;]+/)) {
    if (!piece) continue;
    const code = piece.toUpperCase();
    if (OUTWARD.test(code)) valid.add(code);
    else if (!invalid.includes(piece)) invalid.push(piece);
  }
  return { valid: sortPostcodes([...valid]), invalid };
}

// ── Dates and times ──────────────────────────────────────────────────────────

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A real calendar date written YYYY-MM-DD (so not 2027-02-30). */
export function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** "Sat 17 Apr 2027" from a YYYY-MM-DD calendar date. */
export function siteDate(date: string): string {
  if (!isCalendarDate(date)) return date;
  const [y, m, d] = date.split("-").map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]} ${d} ${MONTHS[m! - 1]} ${y}`;
}

/** "9:00am", "1:20pm" from HH:MM, as the portal writes times. */
export function siteClock(hhmm: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!match) return hhmm;
  const hour = Number(match[1]);
  return `${hour % 12 === 0 ? 12 : hour % 12}:${match[2]}${hour < 12 ? "am" : "pm"}`;
}

/** "Sat 19 Dec 2026 at 2:30pm" (London) from an ISO instant. */
export function savedAt(iso: string): string {
  if (!Number.isFinite(Date.parse(iso))) return "";
  return `${siteDate(londonDateOf(iso))} at ${time(iso)}`;
}

// ── The page's working copy ──────────────────────────────────────────────────

/**
 * What is on the page while it is being edited: every price as the text in
 * its box, and each event's dates and each area's districts as lists.
 */
export interface SiteDraft {
  /** Price text by `priceKey(list, row, column)`. */
  prices: Record<string, string>;
  /** By event id. */
  dates: Record<string, SiteEventDate[]>;
  /** By area id. */
  postcodes: Record<string, string[]>;
  /** A price list's name on the website, by list id: only lists that have one. */
  labels: Record<string, string>;
}

export const priceKey = (listId: string, rowId: string, columnId: string) => `${listId}/${rowId}/${columnId}`;

export function draftOf(content: SiteContent): SiteDraft {
  const prices: Record<string, string> = {};
  for (const list of content.priceLists ?? []) {
    for (const row of list.rows) {
      for (const column of list.columns) prices[priceKey(list.id, row.id, column.id)] = poundsText(row.prices?.[column.id]);
    }
  }
  return {
    prices,
    dates: Object.fromEntries((content.events ?? []).map((event) => [event.id, event.dates.map((d) => ({ date: d.date, times: [...d.times] }))])),
    postcodes: Object.fromEntries((content.areas ?? []).map((area) => [area.id, [...area.postcodes]])),
    labels: Object.fromEntries((content.priceLists ?? []).filter((list) => typeof list.label === "string").map((list) => [list.id, list.label!])),
  };
}

/** One thing to put right before saving, and where it is on the page. */
export interface SiteProblem {
  /** A `priceKey`, `labelKey`, `date:<event>/<date>`, `event:<id>` or `area:<id>`. */
  at: string;
  message: string;
}

export const dateKey = (eventId: string, date: string) => `date:${eventId}/${date}`;
export const labelKey = (listId: string) => `label:${listId}`;

/**
 * The document to save: the stored one's structure, untouched, with the
 * page's values in it, dates and times and districts in the API's order. Or
 * what is wrong, by the API's own rules.
 */
export function contentFromDraft(stored: SiteContent, draft: SiteDraft): { content: SiteContent; problems: SiteProblem[] } {
  const problems: SiteProblem[] = [];

  const labelOf = (list: SitePriceList) => {
    const label = (draft.labels?.[list.id] ?? list.label ?? "").trim();
    if (label.length > SITE_LABEL_MAX) problems.push({ at: labelKey(list.id), message: `The name on your website can be at most ${SITE_LABEL_MAX} characters.` });
    return label;
  };

  const priceLists = (stored.priceLists ?? []).map((list) => ({
    ...list,
    ...(typeof list.label === "string" ? { label: labelOf(list) } : {}),
    rows: list.rows.map((row) => ({
      ...row,
      prices: Object.fromEntries(
        list.columns.map((column) => {
          const key = priceKey(list.id, row.id, column.id);
          const parsed = parsePounds(draft.prices[key] ?? "");
          if (!parsed.ok) problems.push({ at: key, message: parsed.error });
          return [column.id, parsed.ok ? parsed.pence : (row.prices?.[column.id] ?? null)];
        })
      ),
    })),
  }));

  const events = (stored.events ?? []).map((event) => {
    const allowed = [...event.times].sort();
    const dates = [...(draft.dates[event.id] ?? [])]
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .map((entry) => ({ date: entry.date, times: allowed.filter((t) => entry.times.includes(t)) }));
    if (dates.length > SITE_DATES_MAX) problems.push({ at: `event:${event.id}`, message: `${event.title} can have ${SITE_DATES_MAX} dates at most.` });
    dates.forEach((entry, index) => {
      if (!isCalendarDate(entry.date)) problems.push({ at: dateKey(event.id, entry.date), message: `${entry.date} is not a date.` });
      else if (index > 0 && dates[index - 1]!.date === entry.date) problems.push({ at: dateKey(event.id, entry.date), message: `${siteDate(entry.date)} is listed twice.` });
      else if (!entry.times.length) {
        problems.push({ at: dateKey(event.id, entry.date), message: `Choose at least one start time for ${siteDate(entry.date)}, or remove the date.` });
      }
    });
    return { ...event, dates };
  });

  const areas = (stored.areas ?? []).map((area) => {
    const postcodes = sortPostcodes([...new Set(draft.postcodes[area.id] ?? [])]);
    if (postcodes.length > SITE_POSTCODES_MAX) problems.push({ at: `area:${area.id}`, message: `${area.title} can have ${SITE_POSTCODES_MAX} postcode districts at most.` });
    const bad = postcodes.find((code) => !OUTWARD.test(code));
    if (bad) problems.push({ at: `area:${area.id}`, message: `${bad} is not a postcode district.` });
    return { ...area, postcodes };
  });

  return { content: { ...stored, priceLists, events, areas }, problems };
}

/** A site address safe to link to: https only. */
export function siteLink(url: string | null | undefined): { href: string; label: string } | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    return { href: parsed.toString(), label: parsed.host.replace(/^www\./, "") + (parsed.pathname === "/" ? "" : parsed.pathname) };
  } catch {
    return null;
  }
}
