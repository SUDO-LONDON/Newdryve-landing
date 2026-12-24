import { SITE_URL, BRAND, PRICING, APP } from '../config/site';

/**
 * A question and its plain-text answer. `id` makes the question linkable
 * (`/faq#<id>`); `more` links to the guide that answers it in full.
 */
export type FaqItem = { q: string; a: string; id?: string; more?: { href: string; label: string } };

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}#organization`,
  name: BRAND.name,
  legalName: BRAND.legalName,
  url: SITE_URL,
  logo: `${SITE_URL}/og.png`,
  email: BRAND.email,
  description:
    'Newdryve is a marketplace connecting UK learner drivers with DVSA-verified, ADI-qualified driving instructors. Live in Norwich.',
  address: {
    '@type': 'PostalAddress',
    addressLocality: BRAND.city,
    addressRegion: BRAND.region,
    addressCountry: BRAND.country,
  },
  areaServed: { '@type': 'City', name: BRAND.city },
  sameAs: [BRAND.instagram, APP.ios.url, APP.android.url, BRAND.trustpilot, BRAND.crunchbase].filter(Boolean),
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}#website`,
  url: SITE_URL,
  name: BRAND.name,
  inLanguage: 'en-GB',
  publisher: { '@id': `${SITE_URL}#organization` },
};

/**
 * Service schema for the learner side. Deliberately carries no aggregateRating:
 * Newdryve has no review corpus yet, and inventing one would be fabricated
 * social proof (and a Google structured-data violation).
 */
export const learnerServiceSchema = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  '@id': `${SITE_URL}#learner-service`,
  name: 'Driving lesson booking in Norwich',
  serviceType: 'Driving lesson booking',
  provider: { '@id': `${SITE_URL}#organization` },
  areaServed: {
    '@type': 'City',
    name: BRAND.city,
    containedInPlace: { '@type': 'AdministrativeArea', name: BRAND.region },
  },
  audience: { '@type': 'Audience', audienceType: 'Learner drivers' },
  description:
    'Find a DVSA-verified, ADI-qualified driving instructor in Norwich, see real availability and book a lesson in under 60 seconds. Newdryve charges learners nothing.',
};

/** Software schema for the instructor side, priced at the real £29/month. */
export const instructorAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}#instructor-app`,
  name: 'Newdryve for instructors',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Android, iOS',
  url: `${SITE_URL}/instructors`,
  publisher: { '@id': `${SITE_URL}#organization` },
  description:
    'The all-in-one app for driving instructors: diary and availability, existing pupils, progress mapped to the DVSA test, card, cash and bank-transfer payments, earnings, receipt scanning and PDF and CSV accountant exports, plus new learners from the Newdryve marketplace. Late cancellations are charged automatically under the instructor’s own policy: by default 50% within 24 hours, and always the full lesson price within 30 minutes. Newdryve takes 0% commission.',
  offers: {
    '@type': 'Offer',
    price: '29.00',
    priceCurrency: 'GBP',
    category: 'subscription',
    description: `${PRICING.monthlyWithPeriod} flat. ${PRICING.commission} Newdryve commission. ${PRICING.cancelAnytime}.`,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: '29.00',
      priceCurrency: 'GBP',
      unitCode: 'MON',
      billingDuration: 1,
    },
  },
};

export function faqSchema(items: readonly FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

/** The trail to a page, home first. The last entry is the page itself. */
export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  const href = (path: string) => new URL(path, SITE_URL).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${href(trail[trail.length - 1].path)}#breadcrumb`,
    itemListElement: trail.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      item: href(entry.path),
    })),
  };
}

/** A date written out ("13 December 2026") as an ISO date, which is what search engines read. */
export function isoDate(written: string) {
  const date = new Date(`${written} 12:00 UTC`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}

/**
 * The Article (or Service) node of a content page: a town, a test centre or a
 * guide. Used by pages/[...slug].astro and by pages/test-centres.astro.
 */
export function contentPageSchema(page: {
  slug: string;
  h1: string;
  description: string;
  schemaKind: 'Article' | 'Service';
  lastReviewed: string;
}) {
  const canonical = new URL(`/${page.slug}`, SITE_URL).href;
  const reviewedIso = isoDate(page.lastReviewed);
  return {
    '@context': 'https://schema.org',
    '@type': page.schemaKind,
    '@id': `${canonical}#content`,
    url: canonical,
    name: page.h1,
    headline: page.h1,
    description: page.description,
    inLanguage: 'en-GB',
    publisher: { '@id': `${SITE_URL}#organization` },
    mainEntityOfPage: canonical,
    ...(page.schemaKind === 'Article' && reviewedIso
      ? { dateModified: reviewedIso, author: { '@id': `${SITE_URL}#organization` } }
      : {}),
  };
}
