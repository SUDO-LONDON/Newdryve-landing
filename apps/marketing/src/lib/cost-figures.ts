/**
 * The prices on /guides/driving-lesson-cost.
 *
 * No price is typed in here. Each one is read out of the page that already
 * states it with its source:
 *
 * - what a lesson costs an hour, the theory fee and the practical fee: the
 *   costs page's own quick facts in content/seo-pages.ts
 * - the provisional licence fee: the provisional licence guide
 * - how many hours learners take: the how-many-lessons guide
 *
 * The "rough bill" on the page adds these up. Its starting point is the
 * middle of each range, and the reader moves it from there, so the total is a
 * worked example and the page says so.
 *
 * If a guide is reworded so that a price can no longer be found, the build
 * stops with a message naming what is missing. Fix the pattern below; do not
 * replace it with a typed-in number.
 */
import { seoPageMap, type SeoPage } from '../content/seo-pages';

const COSTS = 'guides/driving-lesson-cost';
const LESSONS = 'guides/how-many-lessons-to-pass';
const LICENCE = 'guides/provisional-driving-licence';

type Source = { label: string; href: string };

function fail(what: string): never {
  throw new Error(`cost-figures: could not find ${what}. See src/lib/cost-figures.ts.`);
}

function page(slug: string): SeoPage {
  return seoPageMap.get(slug) ?? fail(`the page "${slug}"`);
}

function fact(of: SeoPage, label: string) {
  return of.quickFacts.find((entry) => entry.label === label) ?? fail(`the fact "${label}" on /${of.slug}`);
}

function number(text: string, pattern: RegExp, what: string) {
  const found = text.match(pattern)?.[1];
  return found ? Number(found) : fail(what);
}

function sourceFrom(of: SeoPage, hrefPart: string): Source {
  return of.sources.find((source) => source.href.includes(hrefPart)) ?? fail(`a source on /${of.slug} from ${hrefPart}`);
}

const middle = (low: number, high: number) => Math.round((low + high) / 2);

const costs = page(COSTS);
const rate = fact(costs, 'Common hourly range');
const practical = fact(costs, 'Official practical test fee');
const theory = fact(costs, 'Theory test fee');
const licence = fact(page(LICENCE), 'Cost');
const hours = fact(page(LESSONS), 'With an instructor');

const testFees = sourceFrom(costs, 'gov.uk/driving-test-cost');

/** What an hour's lesson costs: the range, and the middle of it. */
export const lessonRate = (() => {
  const low = number(rate.value, /£(\d+) to £\d+/, 'the low end of the hourly lesson price');
  const high = number(rate.value, /£\d+ to £(\d+)/, 'the high end of the hourly lesson price');
  return { low, high, middle: middle(low, high), source: sourceFrom(costs, 'rac.co.uk') };
})();

/** How many hours learners take with an instructor: the range, and the middle of it. */
export const lessonHours = (() => {
  const low = number(hours.value, /^(\d+) to \d+ hours/, 'the low end of the hours learners take');
  const high = number(hours.value, /^\d+ to (\d+) hours/, 'the high end of the hours learners take');
  return { low, high, middle: middle(low, high), source: hours.source ?? fail('the source of the hours learners take') };
})();

export const practicalFee = {
  weekday: number(practical.value, /£(\d+) weekday/, 'the weekday practical test fee'),
  evening: number(practical.value, /£(\d+) evening/, 'the evening and weekend practical test fee'),
  source: testFees,
};

export const theoryFee = {
  fee: number(theory.value, /^£(\d+)/, 'the theory test fee'),
  source: testFees,
};

export const licenceFee = {
  online: number(licence.value, /£(\d+) online/, 'the provisional licence fee online'),
  post: number(licence.value, /£(\d+) by post/, 'the provisional licence fee by post'),
  source: licence.source ?? fail('the source of the provisional licence fee'),
};

/** "£1,935" */
export const pounds = (amount: number) => `£${amount.toLocaleString('en-GB')}`;
