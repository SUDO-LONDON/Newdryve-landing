/**
 * The site's search and sharing metadata, in one place.
 *
 * PAGES holds the title and description of every hand-built page, keyed by its
 * path. The content pages (towns, test centres and guides) keep theirs beside
 * their text in src/content/seo-pages.ts and src/content/learner-guides.ts.
 * SeoHead.astro turns either into the tags in the page head, and
 * scripts/check-seo.mjs checks the result on every build.
 *
 * Rules, the same ones the check enforces:
 * - A title is at most 60 characters and no two pages share one. Drop the
 *   " | Newdryve" ending before cutting a word people search for.
 * - A description is one or two plain sentences, 70 to 170 characters, and no
 *   two indexable pages share one.
 * - A page has one address: no trailing slash, except the home page.
 * - Nothing here may claim a fact that src/config/site.ts does not hold.
 */
import { SITE_URL, BRAND, PRICING } from '../config/site';

export type PageMeta = {
  title: string;
  description: string;
  /** Kept out of search results and the sitemap. Links on it are still followed. */
  noindex?: boolean;
  /** Which share image the page uses. Defaults to the learner card. */
  share?: keyof typeof SHARE_IMAGES;
};

/**
 * Share images (1200 x 630), made by scripts/generate-og.mjs. Bump `version`
 * when an image changes: it goes on the image URL, and social networks keep
 * their copy of an image until its URL changes.
 */
export const SHARE_IMAGES = {
  learner: {
    path: '/og.png',
    alt: 'Newdryve: driving lessons in Norwich, minus the faff',
    version: '1',
  },
  instructor: {
    path: '/og/instructors.png',
    alt: `Newdryve for driving instructors: one app for your diary, pupils and payments, ${PRICING.monthlyWithPeriod}`,
    version: '1',
  },
} as const;

export const PAGES = {
  '/': {
    title: 'Book Driving Lessons in Norwich | Newdryve',
    description:
      'Book driving lessons in Norwich in the Newdryve app: verified instructors, their real free slots, no ringing round. Free for learners on iPhone and Android.',
  },
  '/faq': {
    title: 'Newdryve FAQ: Learners, Instructors and Driving Schools',
    description:
      'Answers for learner drivers, driving instructors and driving schools: booking, payments, cancellations and payouts, plus licences, tests and testing in Norwich.',
  },
  '/guides': {
    title: 'Learner Driver Guides for Norwich and the UK | Newdryve',
    description:
      'Guides for learner drivers: provisional licences, lessons, the theory test, booking and taking the driving test, and the Norwich Peachman Way test centre.',
  },
  '/driving-lessons/norwich/availability': {
    title: 'Norwich Driving Instructors Available This Week | Newdryve',
    // No time in the description: search engines keep it far longer than a slot lasts.
    description:
      'See which Norwich driving instructors are free in the next two weeks, manual and automatic, with prices and next free times. Request a lesson in the Newdryve app.',
  },
  '/instructors': {
    title: 'Driving Instructor App: Diary, Pupils, Payments | Newdryve',
    description: `The all-in-one app for driving instructors: diary, pupils, DVSA progress tracking, payments and expenses, plus new learners. ${PRICING.monthlyWithPeriod}, ${PRICING.commission} commission.`,
    share: 'instructor',
  },
  '/instructors/features': {
    title: 'Driving Instructor Software with Built-In Pupil Booking',
    description:
      'Every Newdryve feature for driving instructors: diary, pupils, DVSA progress tracking, payments, cancellation cover, expenses, accountant exports and new learners.',
    share: 'instructor',
  },
  '/instructors/apply': {
    title: 'Apply to Teach Driving Lessons with Newdryve',
    description: `Apply to teach with Newdryve. Set your own hours, areas and prices, pay ${PRICING.commission} Newdryve commission on lesson payments, and get approved before taking bookings.`,
    share: 'instructor',
  },
  '/privacy': {
    title: 'Newdryve Privacy Policy | Learner and Instructor Data',
    description: `Read how ${BRAND.legalName} collects, uses, shares, protects and deletes learner, instructor and account data across the app and website.`,
  },
  '/delete-account': {
    title: 'Delete Your Newdryve Account',
    description:
      'How learners and driving instructors can delete a Newdryve account and what happens to their data.',
  },
  '/terms': {
    title: 'Terms and Conditions | Newdryve',
    description:
      'Read the Newdryve terms for learner accounts, instructor accounts, bookings, payments, cancellations, refunds and account deletion.',
    noindex: true,
  },
  '/datadeletion': {
    title: 'Request Data Deletion | Newdryve',
    description:
      'Request deletion of your Newdryve account and eligible personal data, including identity checks before data is removed or anonymised.',
    noindex: true,
  },
  '/reset-password': {
    title: 'Set a New Password | Newdryve Account Security',
    description:
      'Create a new password for your Newdryve account using the secure reset link sent through the app authentication flow.',
    noindex: true,
  },
  '/404': {
    title: 'Page Not Found | Newdryve',
    description:
      'This Newdryve page does not exist or has moved. Find driving lessons in Norwich, learner guides and the instructor app from the home page.',
    noindex: true,
  },
} as const satisfies Record<string, PageMeta>;

export type PagePath = keyof typeof PAGES;

/** The title, description and flags of a hand-built page. */
export function pageMeta(path: PagePath): PageMeta {
  return PAGES[path];
}

/** The one public address of a path: absolute, and without a trailing slash except on the home page. */
export function abs(path: string): string {
  const clean = path === '/' ? '/' : path.replace(/\/+$/, '');
  return clean === '/' ? `${SITE_URL}/` : `${SITE_URL}${clean}`;
}

/** The share image for a page: its absolute URL (versioned) and its alt text. */
export function shareImage(kind: keyof typeof SHARE_IMAGES = 'learner') {
  const image = SHARE_IMAGES[kind];
  return { url: `${SITE_URL}${image.path}?v=${image.version}`, alt: image.alt };
}

type Node = Record<string, unknown>;

/**
 * One JSON-LD graph for a page. Every page names the organisation and the
 * website; an indexable page also describes itself as a WebPage, linked to
 * both and to its breadcrumb. The page's own nodes (a service, an article, its
 * FAQ) follow. A node that appears twice (same @id) is kept once.
 */
export function pageGraph(options: {
  path: string;
  title: string;
  description: string;
  image: string;
  nodes: readonly object[];
  indexable: boolean;
  modified?: string;
}) {
  const url = abs(options.path);
  const nodes = options.nodes.map((node) => {
    const { '@context': _context, ...rest } = node as Node;
    return rest as Node;
  });
  const breadcrumb = nodes.find((node) => node['@type'] === 'BreadcrumbList');

  const webPage: Node = {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: options.title,
    description: options.description,
    inLanguage: 'en-GB',
    isPartOf: { '@id': `${SITE_URL}#website` },
    publisher: { '@id': `${SITE_URL}#organization` },
    primaryImageOfPage: { '@type': 'ImageObject', url: options.image },
    ...(breadcrumb?.['@id'] ? { breadcrumb: { '@id': breadcrumb['@id'] } } : {}),
    ...(options.modified ? { dateModified: options.modified } : {}),
  };

  const seen = new Set<string>();
  const graph = [...(options.indexable ? [webPage] : []), ...nodes].filter((node) => {
    const id = typeof node['@id'] === 'string' ? node['@id'] : undefined;
    if (!id) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  return { '@context': 'https://schema.org', '@graph': graph };
}
