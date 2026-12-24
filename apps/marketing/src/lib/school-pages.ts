/**
 * Which driving schools have a public page of their own, and at what address:
 * /driving-schools/<slug>, e.g. /driving-schools/chilled-driving-tuition.
 *
 * A school gets a page when it is on the live list of who teaches in Norwich
 * (src/lib/norwich-availability.ts), which is the list the app shows anyone
 * browsing. Solo instructors do not get one: a page about one named person is
 * a different decision from a page about a business.
 *
 * The address comes from the school's name, so that a search for the school
 * finds a readable address. Renaming a school in the app therefore moves its
 * page: add a 301 from the old address (the legacy redirects in
 * scripts/railway-start-landing.cjs) when that happens.
 *
 * This file knows only names and ids, and imports nothing at run time, so
 * norwich-availability.ts can use it without a circular import. What a page
 * says is in school-page-copy.ts.
 */
import type { ListingCard } from './norwich-availability';

export const SCHOOLS_PATH = '/driving-schools';

/**
 * Schools that are on the live list but asked not to have a page of their
 * own, by id, so a rename never brings one back. None today.
 */
export const SCHOOLS_WITHOUT_A_PAGE: ReadonlySet<string> = new Set<string>();

/** "Chilled Driving Tuition" -> "chilled-driving-tuition". Empty when the name has no letters or digits. */
export function schoolSlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export type SchoolPage = { slug: string; path: string; school: ListingCard };

/**
 * One page per school on the list. Two schools whose names make the same
 * slug (or a name that makes none) each get the start of their id on the end,
 * so no address ever means two schools.
 */
export function schoolPages(listings: readonly ListingCard[]): SchoolPage[] {
  const schools = listings.filter((listing) => listing.kind === 'school' && !SCHOOLS_WITHOUT_A_PAGE.has(listing.id));
  const plain = schools.map((school) => schoolSlug(school.name));
  return schools.map((school, index) => {
    const shared = !plain[index] || plain.filter((slug) => slug === plain[index]).length > 1;
    const slug = shared ? [plain[index] || 'school', schoolSlug(school.id).slice(0, 8)].join('-') : plain[index];
    return { slug, path: `${SCHOOLS_PATH}/${slug}`, school };
  });
}

/** Each school's page address by its id, for linking a school's name to its page. */
export function schoolPagePaths(listings: readonly ListingCard[]): Map<string, string> {
  return new Map(schoolPages(listings).map((page) => [page.school.id, page.path]));
}
