/**
 * The four test centres compared on /test-centres: Norwich's own (Peachman
 * Way) and the three a Norwich test can be moved to.
 *
 * No figure is typed in here. Each one is read out of the page that already
 * states it with its source, so the comparison cannot drift from the guides:
 *
 * - which three centres: the Peachman Way page's "You can move your test to"
 * - pass rates: the Peachman Way page and the Norwich pass-rate guide
 * - waits: the Peachman Way page and the waiting-times guide
 * - postcodes and positions: data/driving-test-centres.ts
 * - miles and direction: worked out from those positions (a straight line
 *   between postcodes, so say "in a straight line" wherever they are shown)
 *
 * If a guide is reworded so that a figure can no longer be found, the build
 * stops with a message naming what is missing. Fix the pattern below; do not
 * replace it with a typed-in number.
 */
import { drivingTestCentres, type DrivingTestCentre } from '../data/driving-test-centres';
import { seoPageMap, type SeoPage } from '../content/seo-pages';

const PEACHMAN = 'test-centres/norwich-peachman-way';
const PASS_RATE_GUIDE = 'guides/norwich-driving-test-pass-rate';
const WAITING_GUIDE = 'guides/driving-test-waiting-times';

export type ComparedCentre = {
  /** As the guides write it: "Peachman Way", "King’s Lynn". */
  name: string;
  postcode: string;
  latitude: number;
  longitude: number;
  /** e.g. "61.7%" */
  passRate: string;
  /** Median weeks from booking to test, e.g. "10.7" */
  waitWeeks: string;
};

export type NearbyCentre = ComparedCentre & {
  /** Straight-line miles from Peachman Way, rounded. */
  miles: number;
  /** "south-east", "west", ... from Peachman Way. */
  direction: string;
};

function fail(what: string): never {
  throw new Error(`centre-figures: could not find ${what}. See src/lib/centre-figures.ts.`);
}

function page(slug: string): SeoPage {
  return seoPageMap.get(slug) ?? fail(`the page "${slug}"`);
}

function fact(of: SeoPage, label: string) {
  return of.quickFacts.find((entry) => entry.label === label) ?? fail(`the fact "${label}" on /${of.slug}`);
}

function pick(text: string, pattern: RegExp, what: string): string {
  return text.match(pattern)?.[1] ?? fail(what);
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, '');

/** The DVSA centre a guide means by "Lowestoft" or "King’s Lynn". */
function centreNamed(name: string): DrivingTestCentre {
  const matches = drivingTestCentres.filter((centre) => letters(centre.name).startsWith(letters(name)));
  return matches.length === 1 ? matches[0] : fail(`exactly one DVSA centre called "${name}"`);
}

const EARTH_RADIUS_MILES = 3958.8;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

function milesBetween(a: DrivingTestCentre, b: DrivingTestCentre) {
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h));
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

function directionFrom(a: DrivingTestCentre, b: DrivingTestCentre) {
  const dLon = radians(b.longitude - a.longitude);
  const y = Math.sin(dLon) * Math.cos(radians(b.latitude));
  const x =
    Math.cos(radians(a.latitude)) * Math.sin(radians(b.latitude)) -
    Math.sin(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.cos(dLon);
  const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return COMPASS[Math.round(bearing / 45) % 8];
}

const peachmanPage = page(PEACHMAN);
const passGuide = page(PASS_RATE_GUIDE);
const waitGuide = page(WAITING_GUIDE);

const passFact = fact(peachmanPage, 'Pass rate');
const waitFact = fact(peachmanPage, 'Typical wait');
const movesFact = fact(peachmanPage, 'You can move your test to');

/** "April 2025 to March 2026" */
export const passRatePeriod = pick(
  passFact.value,
  /([A-Z][a-z]+ \d{4} to [A-Z][a-z]+ \d{4})/,
  'the year the Peachman Way pass rate covers',
);
/** "November 2026" */
export const waitPeriod = pick(waitFact.value, /median, ([A-Z][a-z]+ \d{4})/, 'the month the Peachman Way wait covers');

/** Where the figures come from (DVSA's car test data). */
export const figuresSource = passFact.source ?? fail('the source of the Peachman Way pass rate');
/** Where the list of three centres comes from (GOV.UK). */
export const movesSource = movesFact.source ?? fail('the source of the centres a Norwich test can move to');

const peachmanCentre = centreNamed('Norwich (Peachman Way)');

export const norwichCentre: ComparedCentre = {
  name: 'Peachman Way',
  postcode: peachmanCentre.postcode,
  latitude: peachmanCentre.latitude,
  longitude: peachmanCentre.longitude,
  passRate: pick(passFact.value, /^(\d+(?:\.\d+)?%)/, 'the Peachman Way pass rate'),
  waitWeeks: pick(waitFact.value, /^(\d+(?:\.\d+)?) weeks/, 'the Peachman Way wait'),
};

export const greatBritain = {
  passRate: pick(passFact.value, /Great Britain: (\d+(?:\.\d+)?%)/, 'the Great Britain pass rate'),
  waitWeeks: pick(
    fact(waitGuide, 'Great Britain').value,
    /^(\d+(?:\.\d+)?) weeks/,
    'the Great Britain wait in the waiting-times guide',
  ),
};

/* The nearby figures must be for the same year and month as Norwich's, so
   only sections that name that year (or month) are read. */
const passItems = passGuide.sections
  .filter((section) => section.body.some((text) => text.includes(passRatePeriod)))
  .flatMap((section) => section.items ?? []);
const waitText =
  waitGuide.sections
    .filter((section) => section.body.some((text) => text.includes(waitPeriod)))
    .flatMap((section) => section.body)
    .join(' ') || fail(`a section of /${WAITING_GUIDE} about ${waitPeriod}`);

const nearbyNames = movesFact.value.split(/,\s*|\s+or\s+/).filter(Boolean);
if (nearbyNames.length !== 3) fail('three centres in "You can move your test to" on the Peachman Way page');

export const nearbyCentres: readonly NearbyCentre[] = nearbyNames
  .map((name) => {
    const centre = centreNamed(name);
    const item =
      passItems.find((entry) => entry.title.startsWith(name)) ??
      fail(`the ${passRatePeriod} pass rate for ${name} in /${PASS_RATE_GUIDE}`);
    return {
      name,
      postcode: centre.postcode,
      latitude: centre.latitude,
      longitude: centre.longitude,
      passRate: pick(item.body, /^(\d+(?:\.\d+)?%)/, `the pass rate for ${name}`),
      waitWeeks: pick(
        waitText,
        new RegExp(`(\\d+(?:\\.\\d+)?)(?: weeks)? at ${escapeRegExp(name)}`),
        `the wait for ${name} in /${WAITING_GUIDE}`,
      ),
      miles: Math.round(milesBetween(peachmanCentre, centre)),
      direction: directionFrom(peachmanCentre, centre),
    };
  })
  .sort((a, b) => a.miles - b.miles);
