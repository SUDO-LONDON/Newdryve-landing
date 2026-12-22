/**
 * Visits to the school's own website, as the portal's Website stats page shows
 * them (`GET /v1/school-desk/site/stats?days=7|28|90`). Counts only, never who.
 */

export const STATS_PERIODS = [7, 28, 90] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];

export interface SiteStats {
  updated_at: string;
  /** The first day the website was counted. Null when nothing has been yet. */
  since: string | null;
  from: string;
  /** Today, so far. */
  to: string;
  visits: number;
  views: number;
  /** The same length of time before. Null unless all of it was counted. */
  previous: { visits: number; views: number } | null;
  days: Array<{ date: string; visits: number; views: number }>;
  pages: Array<{ path: string; visits: number; views: number }>;
  sources: Array<{ name: string; visits: number }>;
  devices: Array<{ name: string; visits: number }>;
  actions: { book: number; call: number; messages: number; checkouts: number; orders: number };
}

export interface SiteStatsResponse {
  connected: boolean;
  /** False while Newdryve has not switched the counting on. */
  ready: boolean;
  stats: SiteStats | null;
}

/** 28 unless the address asks for one of the others. */
export function periodFrom(value: string | string[] | undefined): StatsPeriod {
  return STATS_PERIODS.find((p) => String(p) === value) ?? 28;
}

/** "1,284". Built by hand so the server and the browser always agree. */
export function number(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+$)/g, ",");
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${number(n)} ${n === 1 ? one : many}`;
}

/** "20 more than the 28 days before". */
export function versus(now: number, before: number | undefined, days: StatsPeriod): string | undefined {
  if (before === undefined) return undefined;
  if (now === before) return `Same as the ${days} days before`;
  return `${number(Math.abs(now - before))} ${now > before ? "more" : "fewer"} than the ${days} days before`;
}

/** "Home page", "Weekly driving lessons", "Shop, thanks" from a path on the website. */
export function pageName(path: string): string {
  const words = path
    .split("/")
    .filter(Boolean)
    .map((part) => part.replace(/[-_]+/g, " ").trim())
    .filter(Boolean)
    .join(", ");
  return words ? words[0]!.toUpperCase() + words.slice(1) : "Home page";
}

/** A round top for the chart that halves to a whole number: 2, 4, 6, 8, 10, 20, 40... */
export function chartTop(max: number): number {
  for (let scale = 1; ; scale *= 10) {
    const step = [2, 4, 6, 8, 10].find((s) => s * scale >= max);
    if (step) return step * scale;
  }
}
