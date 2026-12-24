/**
 * What a driving school's own page says (/driving-schools/<slug>): its title,
 * description, questions and structured data.
 *
 * Every sentence is built from what the live list holds for the school
 * (src/lib/norwich-availability.ts), which is what the app shows anyone
 * browsing, or from a rule of the platform that src/config/site.ts and the
 * FAQ already state. Nothing here may say more about a school than that: no
 * reviews, awards, pass rates or history. Where the list holds no value, the
 * sentence or question is left out.
 *
 * The page is Newdryve's page about the school, not the school's own website,
 * and every title and description says "Newdryve" or "the app" so a search
 * result cannot be mistaken for one.
 */
import { BRAND, SITE_URL } from '../config/site';
import { CITY, formatPrice, type Gearbox, type ListingCard } from './norwich-availability';
import type { FaqItem } from './schema';
import type { SchoolPage } from './school-pages';
import { abs } from './seo';

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 170;

/**
 * The longest of these that fits in a title (60 characters). The site's name
 * is dropped before the words people search for, and a very long school name
 * stands alone.
 */
export function schoolTitle(name: string): string {
  const candidates = [
    `${name}, ${CITY}: Prices and Free Times | ${BRAND.name}`,
    `${name}: Prices and Free Times | ${BRAND.name}`,
    `${name}: Prices and Free Times`,
    `${name} | ${BRAND.name}`,
  ];
  return candidates.find((title) => title.length <= TITLE_MAX) ?? name;
}

/** "manual and automatic", "automatic", "manual", or "" when the list does not say. */
export function gearboxWords(gearboxes: readonly Gearbox[]): string {
  const manual = gearboxes.includes('manual');
  const auto = gearboxes.includes('auto');
  if (manual && auto) return 'manual and automatic';
  return auto ? 'automatic' : manual ? 'manual' : '';
}

/** No times or prices here: search engines keep a description far longer than either lasts. */
export function schoolDescription(school: Pick<ListingCard, 'name' | 'gearboxes'>): string {
  const kind = gearboxWords(school.gearboxes);
  const opening = `${school.name} on ${BRAND.name}: ${kind ? `${kind} ` : ''}driving lessons in ${CITY}.`;
  const full = `${opening} See prices, instructors and next free times, then request a lesson in the app.`;
  return full.length <= DESCRIPTION_MAX ? full : `${opening} See prices and free times, then book in the app.`;
}

/** "A", "A and B", "A, B and C". */
export function joinWords(words: readonly string[], last = 'and'): string {
  if (words.length <= 1) return words[0] ?? '';
  return `${words.slice(0, -1).join(', ')} ${last} ${words[words.length - 1]}`;
}

/** "1 hour", "90 minutes", "2 hours". */
export function lessonLength(minutes: number): string {
  if (minutes % 60 !== 0) return `${minutes} minutes`;
  return minutes === 60 ? '1 hour' : `${minutes / 60} hours`;
}

/** "£45 an hour" or "£45 to £75 an hour"; null when the list holds no price. */
export function priceWords(minPence: number | null, maxPence: number | null): string | null {
  if (minPence == null) return null;
  const pounds = (pence: number) => `£${Number.isInteger(pence / 100) ? pence / 100 : (pence / 100).toFixed(2)}`;
  return maxPence != null && maxPence !== minPence ? `${pounds(minPence)} to ${pounds(maxPence)} an hour` : `${pounds(minPence)} an hour`;
}

/**
 * The school's link into the app (/i/school/<id>, src/lib/app-links.ts): a
 * phone goes to its store, and Google Play hands the school back on first
 * launch. The utm values say the visit came from this page.
 */
export function schoolBookingPath(id: string): string {
  return `/i/school/${id}?utm_source=newdryve.com&utm_medium=web&utm_campaign=school-page`;
}

/** The questions a searcher asks about one school, each answered from the list. */
export function schoolFaqs(school: ListingCard): FaqItem[] {
  const { name } = school;
  const price = priceWords(school.priceMinPence, school.priceMaxPence);
  const kind = gearboxWords(school.gearboxes);
  const lengths = school.lessonMinutesOffered.map(lessonLength);

  const faqs: (FaqItem | null)[] = [
    price
      ? {
          q: `How much are driving lessons with ${name}?`,
          a: `Lessons with ${name} cost ${price} on ${BRAND.name}. The app shows the price before you send a request, and ${BRAND.name} adds no booking fee.`,
        }
      : null,
    kind
      ? {
          q: `Does ${name} teach manual or automatic?`,
          a:
            kind === 'manual and automatic'
              ? `Both. ${name} lists manual and automatic lessons on ${BRAND.name}.`
              : `${kind === 'manual' ? 'Manual' : 'Automatic'}. ${name} lists ${kind} lessons on ${BRAND.name}.`,
        }
      : null,
    school.areas.length
      ? {
          q: `Which areas does ${name} cover?`,
          a: `${name} lists ${school.areas.length === 1 ? 'this area' : 'these areas'} on ${BRAND.name}: ${joinWords(school.areas)}. You set your pick-up point when you request a lesson.`,
        }
      : null,
    lengths.length
      ? {
          q: `How long is a lesson with ${name}?`,
          a: `${name} sells lessons of ${joinWords(lengths, 'or')} on ${BRAND.name}.`,
        }
      : null,
    {
      q: `How do I book a lesson with ${name}?`,
      a: `Get the ${BRAND.name} app, free on iPhone and Android, and open ${name}. Pick a free time, set your pick-up point and send a request. It is accepted in the app, and you see the confirmation there.`,
    },
    {
      q: `What if I need to cancel a lesson with ${name}?`,
      a: `${name} sets its own cancellation policy, and the app shows it before you book.`,
    },
  ];
  return faqs.filter((faq): faq is FaqItem => faq !== null);
}

/**
 * The school as structured data. Its @id is the same on the list of who is
 * free, so search engines read both pages as one school. No rating here: the
 * page shows the app's rating as text, as the list does.
 */
export function schoolSchema(page: SchoolPage) {
  const { school } = page;
  const url = abs(page.path);
  const price = formatPrice(school.priceMinPence, school.priceMaxPence);
  const otherAreas = school.areas.filter((area) => area.trim().toLowerCase() !== CITY.toLowerCase());
  return {
    '@context': 'https://schema.org',
    '@type': 'DrivingSchool',
    '@id': `${url}#school`,
    name: school.name,
    mainEntityOfPage: url,
    ...(school.bio ? { description: school.bio } : {}),
    areaServed: [{ '@type': 'City', name: CITY }, ...otherAreas.map((area) => ({ '@type': 'Place', name: area }))],
    ...(price ? { priceRange: price } : {}),
    ...(school.teachers.length
      ? { employee: school.teachers.map((teacher) => ({ '@type': 'Person', name: teacher.name, jobTitle: 'Driving instructor' })) }
      : {}),
    potentialAction: {
      '@type': 'ReserveAction',
      name: `Book a driving lesson with ${school.name} in the ${BRAND.name} app`,
      target: abs(schoolBookingPath(school.id)),
      provider: { '@id': `${SITE_URL}#organization` },
    },
  };
}
