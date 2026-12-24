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
import { BRAND, PRICING, SITE_URL } from '../config/site';
import { CITY, listingPrice, type CancellationTerms, type Gearbox, type ListingCard, type Offer } from './norwich-availability';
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
  const full = `${opening} See prices, instructors and next free times, then book a lesson in the app.`;
  return full.length <= DESCRIPTION_MAX ? full : `${opening} See prices and free times, then book in the app.`;
}

/** "A", "A and B", "A, B and C". */
export function joinWords(words: readonly string[], last = 'and'): string {
  if (words.length <= 1) return words[0] ?? '';
  return `${words.slice(0, -1).join(', ')} ${last} ${words[words.length - 1]}`;
}

const pounds = (pence: number) => `£${Number.isInteger(pence / 100) ? pence / 100 : (pence / 100).toFixed(2)}`;

/** An intro offer of one of these lengths is a single lesson the app books: the school's trial lesson. */
const TRIAL_LESSON_HOURS = [1, 1.5, 2];

export type TrialLesson = { length: string; lengthAdjective: string; price: string; pricePence: number };

/**
 * The school's trial (taster) lesson, when its intro offer is one lesson with
 * a known price: { length: "2 hours", lengthAdjective: "2-hour", price: "£90" }.
 * The app offers it to learners who have not yet had a lesson with the school.
 */
export function trialLesson(offers: readonly Offer[]): TrialLesson | null {
  const offer = offers.find((o) => o.hours != null && TRIAL_LESSON_HOURS.includes(o.hours) && o.pricePence != null);
  if (!offer?.hours || offer.pricePence == null) return null;
  const minutes = offer.hours * 60;
  return {
    length: lessonLength(minutes),
    lengthAdjective: minutes % 60 === 0 ? `${minutes / 60}-hour` : `${minutes}-minute`,
    price: pounds(offer.pricePence),
    pricePence: offer.pricePence,
  };
}

/** "1 hour", "90 minutes", "2 hours". */
export function lessonLength(minutes: number): string {
  if (minutes % 60 !== 0) return `${minutes} minutes`;
  return minutes === 60 ? '1 hour' : `${minutes / 60} hours`;
}

/**
 * "from £40 an hour" or "£45 to £75 an hour"; null when the list holds no
 * price. One price is the school's cheapest hour, never what every lesson
 * costs (see listingPrice in norwich-availability.ts), so it is always "from".
 */
export function priceWords(minPence: number | null, maxPence: number | null): string | null {
  if (minPence == null) return null;
  return maxPence != null && maxPence !== minPence ? `${pounds(minPence)} to ${pounds(maxPence)} an hour` : `from ${pounds(minPence)} an hour`;
}

/** The school's cancellation terms as one sentence; null when the list holds none. */
export function cancellationWords(terms: CancellationTerms | null): string | null {
  if (!terms) return null;
  const notice = terms.noticeHours === 1 ? '1 hour' : `${terms.noticeHours} hours`;
  // Under every policy the last few minutes before a lesson cost its full price (PRICING in site.ts).
  const final = PRICING.finalCancellationWindow;
  const late = {
    none: `After that there is no late fee until the last ${final} before the lesson, when its full price is charged.`,
    half: `After that half the price of the lesson is charged, and its full price in the last ${final} before it starts.`,
    full: 'After that the full price of the lesson is charged.',
  }[terms.lateFee];
  return `Cancelling is free with at least ${notice} of notice. ${late}`;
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
  const trial = trialLesson(school.offers);

  const faqs: (FaqItem | null)[] = [
    price
      ? {
          q: `How much are driving lessons with ${name}?`,
          a: [
            `Lessons with ${name} cost ${price} on ${BRAND.name}.`,
            `The exact price depends on the instructor and the lesson you book. The app shows it before you pay, and ${BRAND.name} adds no booking fee.`,
            trial
              ? `A ${trial.lengthAdjective} trial lesson for new learners is ${trial.price}.`
              : school.offers[0]
                ? `Its intro offer for new learners: ${school.offers[0].title}.`
                : null,
          ]
            .filter(Boolean)
            .join(' '),
        }
      : null,
    trial
      ? {
          q: `Does ${name} offer a trial or taster lesson?`,
          a: `Yes. New learners can book a ${trial.lengthAdjective} trial lesson with ${name} for ${trial.price} in the ${BRAND.name} app.`,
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
          a: `${name} lists ${school.areas.length === 1 ? 'this area' : 'these areas'} on ${BRAND.name}: ${joinWords(school.areas)}. You give your pick-up point in the app before you book.`,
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
      a: `Get the ${BRAND.name} app, free on iPhone and Android, and open ${name}. Give your pick-up point, then pick a lesson and a free time. The app shows the price before you confirm, and ${BRAND.name} adds no booking fee.`,
    },
    {
      q: `What if I need to cancel a lesson with ${name}?`,
      a: [`${name} sets its own cancellation policy, and the app shows it before you book.`, cancellationWords(school.cancellation)]
        .filter(Boolean)
        .join(' '),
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
  const price = listingPrice(school);
  const otherAreas = school.areas.filter((area) => area.trim().toLowerCase() !== CITY.toLowerCase());
  return {
    '@context': 'https://schema.org',
    '@type': 'DrivingSchool',
    '@id': `${url}#school`,
    name: school.name,
    mainEntityOfPage: url,
    // The school's own website is its address; this page is one about it.
    ...(school.website ? { url: school.website, sameAs: [school.website] } : {}),
    ...(school.bio ? { description: school.bio } : {}),
    areaServed: [{ '@type': 'City', name: CITY }, ...otherAreas.map((area) => ({ '@type': 'Place', name: area }))],
    ...(price ? { priceRange: price } : {}),
    ...(trialLesson(school.offers)
      ? {
          makesOffer: {
            '@type': 'Offer',
            name: `${trialLesson(school.offers)!.lengthAdjective} trial driving lesson`,
            price: (trialLesson(school.offers)!.pricePence / 100).toFixed(2),
            priceCurrency: 'GBP',
            eligibleCustomerType: 'New learners',
          },
        }
      : {}),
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
