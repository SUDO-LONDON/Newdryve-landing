/**
 * Who teaches in Norwich and when they are next free, for the public page
 * /driving-lessons/norwich/availability.
 *
 * Read server-side from the same public, unauthenticated API reads the app
 * uses to browse before sign-in (Newdryve repo, backend/src/modules/
 * instructors/index.ts and organisations/discovery.ts):
 *
 *   GET /v1/instructors?area=Norwich                    solo instructors, and school listings
 *   GET /v1/instructors/:id/availability                a solo instructor's free slots
 *   GET /v1/discovery/organisations/:id                 a school and the members who agreed to be named
 *   GET /v1/discovery/organisations/:id/availability    a school's free slots, or one named member's
 *
 * Nothing here is new data: the page shows what the app shows anyone
 * browsing. People are named by first name and last initial ("Sam Q."), as
 * public reviews are; a school by the name the app shows for it (its
 * website's name when it has a Newdryve-built website, else its own).
 *
 * Each school on the list also has a page of its own, built from the same
 * read: src/lib/school-pages.ts.
 *
 * The result is cached in memory for CACHE_MS, so the API sees about one
 * refresh every five minutes however busy the page is, and a failed refresh
 * keeps serving the last good answer.
 */
import { PRODUCTION_API } from './app-links';
import { submitToIndexNow } from './indexnow';
import { schoolPages } from './school-pages';

export const CITY = 'Norwich';
export const TIME_ZONE = 'Europe/London';
/** How far ahead the page looks. The API caps a school's window at 14 days. */
export const WINDOW_DAYS = 14;
export const CACHE_MS = 5 * 60_000;
const REQUEST_TIMEOUT_MS = 8_000;
/** Most solo instructors / schools the page asks about, to bound one refresh. */
const MAX_INSTRUCTORS = 20;
const MAX_SCHOOLS = 10;
const MAX_MEMBERS_PER_SCHOOL = 12;
/** Schools kept off the page by id, so a rename never brings one back. None today. */
export const EXCLUDED_SCHOOL_IDS: ReadonlySet<string> = new Set<string>();

export type Gearbox = 'manual' | 'auto';

export type FreeSlot = { startsAt: string };

export type TeacherCard = {
  name: string | null;
  gearboxes: Gearbox[];
  pricePerHourPence: number | null;
  nextFree: FreeSlot[];
};

export type ListingCard = {
  kind: 'school' | 'instructor';
  id: string;
  name: string;
  bio: string | null;
  gearboxes: Gearbox[];
  priceMinPence: number | null;
  priceMaxPence: number | null;
  areas: string[];
  instructorCount: number;
  ratingAvg: number | null;
  ratingCount: number;
  /** The lesson the free times are for: the shortest one this listing sells. */
  lessonMinutes: number;
  /** Every lesson length this listing sells, shortest first. Empty when it lists none. */
  lessonMinutesOffered: number[];
  /** Free start times for that lesson across the next WINDOW_DAYS. */
  freeSlotCount: number;
  /** Each of those start times, earliest first: a school's own page shows them day by day. */
  freeStarts: string[];
  nextFree: FreeSlot[];
  /** A school's named instructors; empty for a solo instructor. */
  teachers: TeacherCard[];
  /** A school's own website (https), when it has one the app knows. */
  website: string | null;
  /** A school's cancellation terms, shown before booking; null when the API sends none it can read. */
  cancellation: CancellationTerms | null;
  /** A school's live intro offers, in its own words. */
  offers: Offer[];
  /** The test centres a school's instructors teach for. */
  testCentres: TestCentre[];
};

/** Free with this much notice; later than that, this share of the lesson's price is charged. */
export type CancellationTerms = { noticeHours: number; lateFee: 'none' | 'half' | 'full' };
/** `hours` and `pricePence` (the whole offer's price) are null when the API does not give both. */
export type Offer = { title: string; description: string | null; hours: number | null; pricePence: number | null };
export type TestCentre = { slug: string; name: string };

export type NorwichAvailability = {
  fetchedAt: string;
  windowDays: number;
  listings: ListingCard[];
};

/** First name and last initial: "Alan Brazewell" -> "Alan B.". Null when there is no usable name. */
export function publicName(displayName: string | null | undefined): string | null {
  const words = (displayName ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length || words[0].includes('@')) return null;
  const first = words[0];
  const last = words.length > 1 ? words[words.length - 1] : '';
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
}

function londonDayKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(iso)
  );
}

/**
 * A short, spread-out preview of free times: the earliest slot of each of the
 * first `days` days that have one, so a card reads "Sat 2pm, Mon 2:30pm, Tue
 * 9am" rather than three half-hour steps on the same afternoon.
 */
export function previewSlots(startsAts: string[], days = 4): FreeSlot[] {
  const sorted = [...new Set(startsAts)].sort();
  const seen = new Set<string>();
  const out: FreeSlot[] = [];
  for (const startsAt of sorted) {
    const key = londonDayKey(startsAt);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ startsAt });
    if (out.length >= days) break;
  }
  return out;
}

/**
 * "Sat 20 Dec, 2pm" in London time. Always the date, never "today": the page
 * is cached, and search engines keep its text for days.
 */
export function formatSlot(iso: string): string {
  return `${formatDay(iso)}, ${formatTime(iso)}`;
}

/** "Sat 20 Dec" in London time. */
export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
}

/** "2pm" or "2:30pm" in London time. */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true })
    .format(new Date(iso))
    .replace(':00', '')
    .replace(/\s/g, '')
    .toLowerCase();
}

export type FreeDay = { first: string; count: number };

/** Free start times grouped by London day, earliest day first: each day's first time and how many it has. */
export function freeDays(startsAts: string[]): FreeDay[] {
  const days = new Map<string, FreeDay>();
  for (const startsAt of [...new Set(startsAts)].sort()) {
    const key = londonDayKey(startsAt);
    const day = days.get(key);
    if (day) day.count += 1;
    else days.set(key, { first: startsAt, count: 1 });
  }
  return [...days.values()];
}

/**
 * The listings as they stand at `now`: slots that have started since the
 * cached read are dropped, and whoever is free soonest leads (schools and
 * their instructors alike).
 */
export function currentListings(listings: ListingCard[], now: Date): ListingCard[] {
  const nowIso = now.toISOString();
  const upcoming = (slots: FreeSlot[]) => slots.filter((s) => s.startsAt > nowIso);
  const firstOf = (slots: FreeSlot[]) => slots[0]?.startsAt ?? '9999';
  return listings
    .map((l) => {
      const freeStarts = l.freeStarts.filter((startsAt) => startsAt > nowIso);
      return {
        ...l,
        freeStarts,
        freeSlotCount: freeStarts.length,
        nextFree: upcoming(l.nextFree),
        teachers: l.teachers
          .map((t) => ({ ...t, nextFree: upcoming(t.nextFree) }))
          .sort((a, b) => firstOf(a.nextFree).localeCompare(firstOf(b.nextFree)) || (a.name ?? '').localeCompare(b.name ?? '')),
      };
    })
    .sort((a, b) => firstOf(a.nextFree).localeCompare(firstOf(b.nextFree)) || a.name.localeCompare(b.name));
}

export function formatPrice(minPence: number | null, maxPence: number | null): string | null {
  if (minPence == null) return null;
  const pounds = (p: number) => `£${Number.isInteger(p / 100) ? p / 100 : (p / 100).toFixed(2)}`;
  return maxPence != null && maxPence !== minPence ? `${pounds(minPence)}–${pounds(maxPence)}/hr` : `${pounds(minPence)}/hr`;
}

/**
 * A listing's price as the page writes it. A school that gives one price is
 * giving its cheapest hour (a block's when it sells blocks), which the app
 * writes "From £40/hr"; without the "From" it reads as what every lesson costs.
 */
export function listingPrice(listing: Pick<ListingCard, 'kind' | 'priceMinPence' | 'priceMaxPence'>): string | null {
  const price = formatPrice(listing.priceMinPence, listing.priceMaxPence);
  const cheapestOnly = listing.kind === 'school' && (listing.priceMaxPence == null || listing.priceMaxPence === listing.priceMinPence);
  return price && cheapestOnly ? `From ${price}` : price;
}

/** "1-hour lessons", "90-minute lessons", "2-hour lessons". */
export function lessonLabel(minutes: number): string {
  return minutes % 60 === 0 ? `${minutes / 60}-hour lessons` : `${minutes}-minute lessons`;
}

export function gearboxLabel(gearboxes: Gearbox[]): string {
  const manual = gearboxes.includes('manual');
  const auto = gearboxes.includes('auto');
  if (manual && auto) return 'Manual & automatic';
  if (auto) return 'Automatic';
  if (manual) return 'Manual';
  return '';
}

// ---------------------------------------------------------------- API reads

type ApiInstructor = {
  id: string;
  display_name?: string | null;
  bio?: string | null;
  price_per_hour_pence?: number | null;
  transmissions?: string[] | null;
  service_city?: string | null;
  service_areas?: string[] | null;
  rating_avg?: number | null;
  rating_count?: number | null;
};

type ApiLessonType = { code: string; duration_minutes?: number | null };

type ApiOrganisation = {
  id: string;
  name: string;
  /** Its own website's branding. `name` is the name the app shows for the school everywhere. */
  site_brand?: { site_url?: string | null; name?: string | null } | null;
  cancellation_policy?: { notice_hours?: number | null; late_fee_bps?: number | null } | null;
  promotions?: Array<{
    kind?: string | null;
    title?: string | null;
    description?: string | null;
    hours?: number | null;
    price_per_hour_pence?: number | null;
    ends_at?: string | null;
  }> | null;
  test_centres?: Array<{ slug?: string | null; name?: string | null }> | null;
  bio?: string | null;
  instructor_count?: number | null;
  transmissions?: string[] | null;
  service_cities?: string[] | null;
  service_areas?: string[] | null;
  price_per_hour_pence_min?: number | null;
  price_per_hour_pence_max?: number | null;
  lesson_types?: ApiLessonType[] | null;
  rating_avg?: number | null;
  rating_count?: number | null;
};

type ApiMember = {
  instructor_id: string;
  display_name?: string | null;
  price_per_hour_pence?: number | null;
  transmissions?: string[] | null;
};

type ApiSlots = { slots?: Array<{ starts_at: string }> };

export type Fetcher = (url: string) => Promise<unknown>;

function apiOrigin(env: Record<string, string | undefined>): string {
  const raw = (env.NEWDRYVE_API_ORIGIN ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^/\s]+$/i.test(raw) ? raw : PRODUCTION_API;
}

const defaultFetcher: Fetcher = async (url) => {
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'newdryve-marketing/availability' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).pathname}`);
  return res.json();
};

const gearboxesOf = (values: string[] | null | undefined): Gearbox[] =>
  (['manual', 'auto'] as const).filter((g) => (values ?? []).includes(g));

const isNorwich = (values: Array<string | null | undefined>) =>
  values.some((v) => (v ?? '').trim().toLowerCase() === CITY.toLowerCase());

/**
 * The shortest ordinary lesson on offer. Free times must be asked for a lesson
 * the listing sells: Chilled sells no 1-hour lesson, so asking for one made a
 * school with free times read as fully booked. 1h only when none are listed.
 */
export function shortestLesson(types: ApiLessonType[] | null | undefined): { code: string; minutes: number } {
  const offered = (types ?? [])
    .filter((t) => t.code !== 'mock_test' && (t.duration_minutes ?? 0) > 0)
    .map((t) => ({ code: t.code, minutes: t.duration_minutes as number }))
    .sort((a, b) => a.minutes - b.minutes);
  return offered[0] ?? { code: '1h', minutes: 60 };
}

/** Every ordinary lesson length on offer, in minutes, shortest first. Empty when none are listed. */
export function lessonLengths(types: ApiLessonType[] | null | undefined): number[] {
  const minutes = (types ?? [])
    .filter((t) => t.code !== 'mock_test' && (t.duration_minutes ?? 0) > 0)
    .map((t) => t.duration_minutes as number);
  return [...new Set(minutes)].sort((a, b) => a - b);
}

const sortedStarts = (starts: string[] | null): string[] => [...new Set(starts ?? [])].sort();

/** The name the app shows for a school: its website's when it has one, else its own. */
export function schoolName(org: Pick<ApiOrganisation, 'name' | 'site_brand'>): string {
  return org.site_brand?.name?.trim() || org.name;
}

/** The school's website as an https address, or null. */
function websiteOf(org: ApiOrganisation): string | null {
  try {
    const url = new URL(org.site_brand?.site_url ?? '');
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const LATE_FEES = { 0: 'none', 5000: 'half', 10000: 'full' } as const;

/** The policy in words the page can use, or null for values this site does not know how to state. */
export function cancellationTerms(policy: ApiOrganisation['cancellation_policy']): CancellationTerms | null {
  const hours = policy?.notice_hours;
  const lateFee = LATE_FEES[policy?.late_fee_bps as keyof typeof LATE_FEES];
  return typeof hours === 'number' && Number.isInteger(hours) && hours > 0 && hours <= 168 && lateFee ? { noticeHours: hours, lateFee } : null;
}

/** The school's intro offers that are still running at `now`. */
export function liveOffers(promotions: ApiOrganisation['promotions'], now: Date): Offer[] {
  return (promotions ?? [])
    .filter((p) => p.kind === 'intro_rate' && !!p.title?.trim() && (!p.ends_at || new Date(p.ends_at).getTime() > now.getTime()))
    .map((p) => {
      const hours = typeof p.hours === 'number' && p.hours > 0 ? p.hours : null;
      const rate = typeof p.price_per_hour_pence === 'number' && p.price_per_hour_pence > 0 ? p.price_per_hour_pence : null;
      // An intro rate's price is its hours at its hourly rate (the app charges the same sum).
      return {
        title: (p.title as string).trim(),
        description: p.description?.trim() || null,
        hours,
        pricePence: hours && rate ? Math.round(hours * rate) : null,
      };
    });
}

/** Runs `fn` over `items`, at most `limit` at a time. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** Slot start times, or an empty list when the read fails: one bad grid never blanks the page. */
async function slotStarts(fetcher: Fetcher, url: string): Promise<string[] | null> {
  try {
    const body = (await fetcher(url)) as ApiSlots;
    return (body.slots ?? []).map((s) => s.starts_at).filter((s): s is string => typeof s === 'string');
  } catch {
    return null;
  }
}

/** Fetches the page's data straight from the API. Throws only if the listing itself cannot be read. */
export async function fetchNorwichAvailability(
  options: { fetcher?: Fetcher; env?: Record<string, string | undefined>; now?: Date } = {}
): Promise<NorwichAvailability> {
  const fetcher = options.fetcher ?? defaultFetcher;
  const origin = apiOrigin(options.env ?? process.env);
  const now = options.now ?? new Date();
  // From the next half hour, so the API never sees a `from` in the past.
  const from = new Date(Math.ceil((now.getTime() + 60_000) / 1_800_000) * 1_800_000);
  const to = new Date(from.getTime() + WINDOW_DAYS * 86_400_000);
  const range = `from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;

  const listing = (await fetcher(`${origin}/v1/instructors?area=${CITY}&limit=${MAX_INSTRUCTORS}`)) as {
    items?: ApiInstructor[];
    organisations?: ApiOrganisation[];
  };

  const solo = (listing.items ?? []).slice(0, MAX_INSTRUCTORS);
  const schools = (listing.organisations ?? [])
    .filter((o) => !EXCLUDED_SCHOOL_IDS.has(o.id))
    .filter((o) => isNorwich([...(o.service_cities ?? []), ...(o.service_areas ?? [])]))
    .slice(0, MAX_SCHOOLS);

  const soloCards = await mapLimit(solo, 4, async (inst): Promise<ListingCard | null> => {
    const name = publicName(inst.display_name);
    if (!name) return null;
    const types = (await fetcher(`${origin}/v1/instructors/${inst.id}/lesson-types`).catch(() => null)) as {
      items?: ApiLessonType[];
    } | null;
    const lesson = shortestLesson(types?.items);
    const starts = await slotStarts(
      fetcher,
      `${origin}/v1/instructors/${inst.id}/availability?${range}&duration_minutes=${lesson.minutes}&step_minutes=30`
    );
    return {
      kind: 'instructor',
      id: inst.id,
      name,
      bio: inst.bio ?? null,
      gearboxes: gearboxesOf(inst.transmissions),
      priceMinPence: inst.price_per_hour_pence ?? null,
      priceMaxPence: inst.price_per_hour_pence ?? null,
      areas: (inst.service_areas ?? []).filter((a) => !/\(.*\)/.test(a)),
      instructorCount: 1,
      ratingAvg: inst.rating_avg ?? null,
      ratingCount: inst.rating_count ?? 0,
      lessonMinutes: lesson.minutes,
      lessonMinutesOffered: lessonLengths(types?.items),
      freeSlotCount: sortedStarts(starts).length,
      freeStarts: sortedStarts(starts),
      nextFree: previewSlots(starts ?? []),
      teachers: [],
      website: null,
      cancellation: null,
      offers: [],
      testCentres: [],
    };
  });

  const schoolCards = await mapLimit(schools, 2, async (org): Promise<ListingCard> => {
    const base = `${origin}/v1/discovery/organisations/${org.id}`;
    const lesson = shortestLesson(org.lesson_types);
    const [starts, detail] = await Promise.all([
      slotStarts(fetcher, `${base}/availability?${range}&lesson_type_code=${encodeURIComponent(lesson.code)}`),
      fetcher(base).catch(() => null) as Promise<{ members?: ApiMember[] } | null>,
    ]);
    const members = (detail?.members ?? []).slice(0, MAX_MEMBERS_PER_SCHOOL);
    const teachers = (
      await mapLimit(members, 3, async (m): Promise<TeacherCard | null> => {
        const name = publicName(m.display_name);
        if (!name) return null;
        // The school's lesson, so every time on the card is for the same length.
        const own = await slotStarts(
          fetcher,
          `${base}/availability?${range}&lesson_type_code=${encodeURIComponent(lesson.code)}&instructor_id=${m.instructor_id}`
        );
        return {
          name,
          gearboxes: gearboxesOf(m.transmissions),
          pricePerHourPence: m.price_per_hour_pence ?? null,
          nextFree: previewSlots(own ?? [], 3),
        };
      })
    ).filter((t): t is TeacherCard => t !== null);
    return {
      kind: 'school',
      id: org.id,
      name: schoolName(org),
      bio: org.bio ?? null,
      gearboxes: gearboxesOf(org.transmissions),
      priceMinPence: org.price_per_hour_pence_min ?? null,
      priceMaxPence: org.price_per_hour_pence_max ?? null,
      areas: (org.service_areas ?? []).filter((a) => !/\(.*\)/.test(a)),
      instructorCount: org.instructor_count ?? members.length,
      ratingAvg: org.rating_avg ?? null,
      ratingCount: org.rating_count ?? 0,
      lessonMinutes: lesson.minutes,
      lessonMinutesOffered: lessonLengths(org.lesson_types),
      freeSlotCount: sortedStarts(starts).length,
      freeStarts: sortedStarts(starts),
      nextFree: previewSlots(starts ?? []),
      teachers,
      website: websiteOf(org),
      cancellation: cancellationTerms(org.cancellation_policy),
      offers: liveOffers(org.promotions, now),
      testCentres: (org.test_centres ?? [])
        .filter((c): c is { slug: string; name: string } => !!c.slug && !!c.name)
        .map((c) => ({ slug: c.slug, name: c.name })),
    };
  });

  const listings = [...schoolCards, ...soloCards.filter((c): c is ListingCard => c !== null)].sort(
    (a, b) =>
      // Whoever is free soonest first; nobody free goes last.
      (a.nextFree[0]?.startsAt ?? '9999').localeCompare(b.nextFree[0]?.startsAt ?? '9999') || a.name.localeCompare(b.name)
  );

  return { fetchedAt: now.toISOString(), windowDays: WINDOW_DAYS, listings };
}

// ---------------------------------------------------------------- cache

let cached: { at: number; data: NorwichAvailability } | null = null;
let inFlight: Promise<NorwichAvailability> | null = null;

export const PAGE_PATH = '/driving-lessons/norwich/availability';
/** At most one IndexNow ping an hour, however often the times change. */
const INDEXNOW_MIN_INTERVAL_MS = 60 * 60_000;
let lastPing: { at: number; fingerprint: string } | null = null;

/** What a search engine would see change: who is listed and their next free times. */
export function availabilityFingerprint(data: NorwichAvailability): string {
  return JSON.stringify(
    data.listings.map((l) => [l.id, l.nextFree.map((s) => s.startsAt), l.teachers.map((t) => [t.name, t.nextFree.map((s) => s.startsAt)])])
  );
}

/**
 * Asks IndexNow to recrawl the page, and each school's own page (their times
 * come from the same read), when the content changed since the last ping, no
 * more than hourly. Fire-and-forget: the page never waits for it.
 */
function pingIfChanged(data: NorwichAvailability): void {
  const fingerprint = availabilityFingerprint(data);
  const now = Date.now();
  if (lastPing && (lastPing.fingerprint === fingerprint || now - lastPing.at < INDEXNOW_MIN_INTERVAL_MS)) return;
  lastPing = { at: now, fingerprint };
  void submitToIndexNow([PAGE_PATH, ...schoolPages(data.listings).map((page) => page.path)]);
}

/**
 * The cached answer, refreshed when older than CACHE_MS. Concurrent requests
 * share one refresh. A failed refresh serves the last good answer; with none,
 * it returns null and the page shows its "open the app" fallback.
 */
export async function getNorwichAvailability(): Promise<NorwichAvailability | null> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
  inFlight ??= fetchNorwichAvailability()
    .then((data) => {
      cached = { at: Date.now(), data };
      pingIfChanged(data);
      return data;
    })
    .finally(() => {
      inFlight = null;
    });
  try {
    return await inFlight;
  } catch (err) {
    console.error('[availability] refresh failed:', err instanceof Error ? err.message : err);
    return cached?.data ?? null;
  }
}
