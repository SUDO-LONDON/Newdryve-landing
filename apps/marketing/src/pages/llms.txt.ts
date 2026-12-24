/**
 * GET /llms.txt: a plain-text summary of the site for AI assistants and the
 * crawlers that feed them (the llms.txt convention: a title, a one-paragraph
 * summary, then sections of links with a line on each).
 *
 * It is built from the same data as the pages, so it cannot drift from them:
 * facts from src/config/site.ts, page titles and descriptions from
 * src/lib/seo.ts and src/content. Nothing here may state a fact those files
 * do not hold. scripts/check-seo.mjs checks every link in it on each build.
 */
import type { APIRoute } from 'astro';
import { APP, BRAND, PRICING } from '../config/site';
import { GUIDE_GROUPS } from '../content/learner-guides';
import { pagePath, seoPageMap, seoPages } from '../content/seo-pages';
import { PAGES, abs, type PagePath } from '../lib/seo';

const line = (label: string, path: string, note: string) => `- [${label}](${abs(path)}): ${note}`;
const site = (label: string, path: PagePath) => line(label, path, PAGES[path].description);
const content = (slug: string) => {
  const page = seoPageMap.get(slug);
  return page ? line(page.h1, pagePath(page), page.description) : null;
};
const section = (title: string, lines: (string | null)[]) => [`## ${title}`, '', ...lines.filter(Boolean), ''];

const towns = seoPages.filter((page) => page.slug.startsWith('driving-lessons/')).map((page) => content(page.slug));
const testCentres = seoPages.filter((page) => page.slug.startsWith('test-centres')).map((page) => content(page.slug));
const grouped = new Set(GUIDE_GROUPS.flatMap((group) => group.slugs));
const otherGuides = seoPages
  .filter((page) => page.slug.startsWith('guides/') && !grouped.has(page.slug))
  .map((page) => content(page.slug));

const body = [
  `# ${BRAND.name}`,
  '',
  `> ${BRAND.name} is an app that connects learner drivers with driving instructors whose DVSA registration has been checked. It is live in ${BRAND.city}, ${BRAND.region} (UK). Learners see an instructor's real free slots and book in the app, and pay ${BRAND.name} nothing. Instructors run their diary, pupils and payments in the same app for ${PRICING.monthlyWithPeriod} with ${PRICING.commission} commission.`,
  '',
  '## Key facts',
  '',
  `- Company: ${BRAND.legalName}, ${BRAND.city}, ${BRAND.region}, United Kingdom.`,
  `- Where it works: ${BRAND.city} and the surrounding ${BRAND.region} area. Other towns have a waitlist.`,
  `- Learners: free. No booking fee. The learner pays the instructor for the lesson.`,
  `- Instructors: ${PRICING.monthlyWithPeriod} flat, ${PRICING.commission} ${BRAND.name} commission on lesson payments. ${PRICING.cancelAnytime}.`,
  `- Cancelling a lesson: each instructor or driving school sets its own policy, shown before booking. The default is free with ${PRICING.lateCancellationWindow} of notice, ${PRICING.lateCancellationShare} of the lesson price after that, and ${PRICING.finalCancellationShare} within ${PRICING.finalCancellationWindow} of the start.`,
  `- iPhone app: ${APP.ios.url}`,
  `- Android app: ${APP.android.url}`,
  `- Contact: ${BRAND.email} (general), ${BRAND.supportEmail} (support).`,
  '',
  ...section('Learners', [
    site('Book driving lessons in Norwich', '/'),
    site('Instructors free in Norwich this week', '/driving-lessons/norwich/availability'),
    ...towns,
  ]),
  ...section('Test centres', testCentres),
  ...GUIDE_GROUPS.flatMap((group) =>
    section(
      `Guides: ${group.title}`,
      group.slugs.filter((slug) => !slug.startsWith('test-centres')).map((slug) => content(slug)),
    ),
  ),
  ...(otherGuides.length > 0 ? section('Guides: more', otherGuides) : []),
  ...section('Driving instructors and schools', [
    site('The Newdryve app for driving instructors', '/instructors'),
    site('Every instructor feature', '/instructors/features'),
    site('Apply to teach with Newdryve', '/instructors/apply'),
  ]),
  ...section('Help and policies', [
    site('Frequently asked questions', '/faq'),
    line('The same questions as JSON', '/faq.json', 'Every question and answer on the FAQ page, as data.'),
    site('All learner guides', '/guides'),
    site('Privacy policy', '/privacy'),
    site('Delete your account', '/delete-account'),
  ]),
].join('\n');

export const GET: APIRoute = () =>
  new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
