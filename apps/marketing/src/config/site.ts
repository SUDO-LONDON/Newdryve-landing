/**
 * Single source of truth for every factual claim the marketing site makes.
 *
 * Rule for this file: nothing goes in here that cannot be verified. No invented
 * ratings, review counts, testimonials or partner logos. If a fact is not
 * confirmed yet, leave it null and the UI will omit that block entirely rather
 * than render a placeholder that reads as a real claim.
 */

export const SITE_URL = (
  import.meta.env.PUBLIC_SITE_URL || 'https://newdryve.com'
).replace(/\/$/, '');

export const BRAND = {
  name: 'Newdryve',
  legalName: 'NEWDRYVE LTD',
  city: 'Norwich',
  region: 'Norfolk',
  country: 'GB',
  email: 'hello@newdryve.com',
  supportEmail: 'support@newdryve.com',
  instagram: 'https://instagram.com/newdryve',
  // Profiles Newdryve has claimed elsewhere. Listed in the Organization
  // schema's sameAs so search engines tie them to this site.
  trustpilot: 'https://uk.trustpilot.com/review/newdryve.com',
  crunchbase: 'https://www.crunchbase.com/organization/newdryve',
} as const;

/**
 * Instructor subscription pricing. £29/month is the ONLY Newdryve fee that
 * exists. Referenced everywhere rather than hardcoded, so it can never drift
 * between pages.
 */
export const PRICING = {
  monthly: '£29',
  monthlyWithPeriod: '£29/month',
  commission: '0%',
  cancelAnytime: 'Cancel anytime',
  billingCancellation:
    'Cancel any time by emailing support@newdryve.com. Your membership stays active until the end of the current billing period, which is non-refundable.',
  /**
   * The DEFAULT cancellation policy. Since 18 Oct 2026 (app policy r4, Terms
   * clause 11) each instructor or driving school chooses its own: a notice
   * period of 2, 6, 12, 24, 48 or 72 hours, and a late fee of nothing, half or
   * the full price. Copy that quotes these two values must say they are the
   * default, never the rule.
   */
  lateCancellationShare: '50%',
  /** The default notice period; see lateCancellationShare. */
  lateCancellationWindow: '24 hours',
  /** The notice periods an instructor or school can choose from. */
  cancellationNoticeRange: '2 to 72 hours',
  /** Share charged when a learner cancels inside the final window, under every policy. */
  finalCancellationShare: '100%',
  /** The final window: inside this, a learner cancellation costs the full lesson price. */
  finalCancellationWindow: '30 minutes',
} as const;

/**
 * App availability. Both stores are live.
 *
 * android: `https://play.google.com/store/apps/details?id=com.newdryve.app`.
 * ios: approved and live on the UK App Store.
 *
 * web: the home page's "get the app" band (AppBand, id get-the-app), with
 * both store buttons and the QR code. It is the no-JavaScript fallback for
 * every "Get the app" button and where /app sends a desktop browser.
 * app.newdryve.com, the old download page, was retired in December 2026 and
 * no longer resolves. The QR code points at newdryve.com/app
 * (src/pages/app.ts), which sends each phone straight to its store.
 */
export const APP = {
  web: {
    url: '/#get-the-app',
  },
  android: {
    live: true,
    url: 'https://play.google.com/store/apps/details?id=com.newdryve.app',
  },
  ios: {
    live: true,
    url: 'https://apps.apple.com/gb/app/newdryve/id6795593802',
  },
} as const;

/**
 * Real founding instructors only.
 *
 * UNRESOLVED, see the handover notes: gokhandrive.co.uk states coverage of
 * "Enfield, Wood Green, North London", which contradicts the Norwich beachhead
 * positioning used across the site. No area is claimed here until that is
 * confirmed, and `quote` stays null because no statement by him was found on
 * his site. Nothing about him is invented.
 *
 * Set `show: false` to remove the section entirely.
 *
 * Redesign (November 2026): Jed asked for no named founding instructor on the
 * site, so this is off and nothing renders it. Do not reintroduce a name or
 * the instructor's website without his say-so.
 */
export const FOUNDING_INSTRUCTORS = {
  show: false,
  people: [
    {
      name: 'Gokhan Guckiran',
      /** Confirm before publishing. Rendered only when non-null. */
      area: null as string | null,
      website: 'https://gokhandrive.co.uk/',
      /** A real quote in his own words. Never write one on his behalf. */
      quote: null as string | null,
    },
  ],
} as const;

export const NAV_LINKS = [
  { href: '/driving-lessons/norwich', label: 'Lessons' },
  { href: '/test-centres', label: 'Test centres' },
  { href: '/guides/driving-lesson-cost', label: 'Costs' },
  { href: '/instructors', label: 'For instructors' },
  { href: '/faq', label: 'FAQ' },
] as const;

export const INSTRUCTOR_NAV_LINKS = [
  { href: '/instructors/features', label: 'Features' },
  { href: '/instructors#how-it-works', label: 'How it works' },
  { href: '/instructors#pricing', label: 'Pricing' },
  { href: '/instructors#faq', label: 'FAQ' },
  { href: '/', label: 'For learners' },
] as const;

/**
 * Postcode coverage for the home page check.
 *
 * Any postcode in a listed postcode area counts as covered. Jed's call
 * (28 Nov 2026): every Norwich (NR) postcode gets "We cover your area".
 * Matching is on the area letters of the outward code, so NR1, NR18 and NR35
 * match and N1 or CB1 don't.
 */
export const COVERAGE = {
  postcodeAreas: ['NR'],
} as const;

/**
 * Backers strip on the home page. Text only, no logos.
 *
 * UNVERIFIED: these names came from an earlier mockup. Confirm every one is
 * accurate and cleared for public use before this ships, or set `show: false`.
 */
export const BACKERS = {
  show: true,
  backedBy: ['Kickstart Global', 'Google for Startups', 'UEA Enterprise Fund'],
  teachingOnNewdryve: ['Chilled Driving School', '17+ Driving School'],
} as const;

/** Footer link columns. Town, test-centre and guide links are kept for SEO. */
export const FOOTER_COLUMNS = [
  {
    title: 'Lessons by town',
    links: [
      { href: '/driving-lessons/norwich', label: 'Norwich' },
      { href: '/driving-lessons/norwich/automatic', label: 'Automatic in Norwich' },
      { href: '/driving-lessons/wymondham', label: 'Wymondham' },
      { href: '/driving-lessons/dereham', label: 'Dereham' },
      { href: '/driving-lessons/attleborough', label: 'Attleborough' },
      { href: '/driving-lessons/diss', label: 'Diss' },
    ],
  },
  {
    title: 'Test centres',
    links: [
      { href: '/test-centres/norwich-peachman-way', label: 'Peachman Way' },
      { href: '/guides/norwich-driving-test-pass-rate', label: 'Norwich pass rate' },
      { href: '/test-centres', label: 'All test centres near Norwich' },
    ],
  },
  {
    title: 'Guides',
    links: [
      { href: '/guides/driving-lesson-cost', label: 'What lessons cost' },
      { href: '/guides/how-to-find-a-driving-instructor', label: 'Finding a good instructor' },
      { href: '/guides/how-many-lessons-to-pass', label: 'How many lessons to pass' },
      { href: '/guides/theory-test', label: 'The theory test' },
      { href: '/guides/how-to-book-driving-test', label: 'Booking your test' },
      { href: '/guides/learning-to-drive-as-a-student-in-norwich', label: 'Learning as a student' },
      { href: '/guides', label: 'All learner guides' },
    ],
  },
  {
    title: 'Newdryve',
    links: [
      { href: '/instructors', label: 'For instructors' },
      { href: '/faq', label: 'FAQ' },
      { href: 'https://instagram.com/newdryve', label: 'Instagram', external: true },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
      { href: '/datadeletion', label: 'Delete account' },
    ],
  },
] as const;
