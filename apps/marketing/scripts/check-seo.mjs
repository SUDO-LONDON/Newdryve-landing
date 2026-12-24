// Checks the built site for the SEO rules this site keeps, and fails the build if one breaks.
//
// It runs at the end of every `astro build` (the seoCheck integration in astro.config.mjs), so a
// release that breaks a rule never reaches newdryve.com. Run it alone on an existing build with:
//   node scripts/check-seo.mjs
//
// Every page has one address: no trailing slash (/faq), except the home page (/). The canonical
// tag, og:url, the sitemap and every internal link use that form, so nothing points a search
// engine at a redirect.
//
// Errors (fail the build):
//   - a page has no <title>, no meta description, or not exactly one <h1>
//   - two pages share a title, or two indexable pages share a description
//   - an indexable page's canonical is not its own address
//   - a noindex page carries a canonical, or is listed in the sitemap
//   - an indexable page is missing from the sitemap, or the sitemap lists a URL twice or lists
//     one that is not a page
//   - an internal link ends in a slash, points at a page or file that does not exist, or at an
//     anchor (#id) that is not on that page
//   - a share image (og:image) does not exist
//   - a JSON-LD block is not valid JSON
//   - robots.txt does not name the sitemap, or llms.txt is missing or links to a page that is gone
//   - sitemap-index.xml does not name /sitemap-schools.xml, the live list of the schools' own pages
// Warnings (printed, do not fail):
//   - title over 60 characters, description outside 70 to 170 characters
//   - a heading level is skipped (an h2 followed by an h4)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Indexable pages rendered on request, so they have no HTML file in the build. */
export const SERVER_PAGES = ['/driving-lessons/norwich/availability'];

/**
 * Pages rendered on request whose addresses come from live data, so the build cannot name them:
 * each driving school's own page (/driving-schools/<slug>). They are listed in
 * /sitemap-schools.xml, which is rendered on request too and named in sitemap-index.xml.
 */
export const SERVER_PAGE_PREFIXES = ['/driving-schools/'];

/**
 * Addresses this build does not make but the live site serves: the Next app behind the router
 * (scripts/railway-start-landing.cjs), the app's link pages, and this site's own endpoints.
 */
export const SERVED_ELSEWHERE = [
  '/app',
  '/api/',
  '/ops',
  '/organisations',
  '/thedeck',
  '/instructor/',
  '/connect/',
  '/instructors/activate',
  '/i/',
  '/claim/',
  '/track/',
  '/.well-known/',
];

const ENTITIES = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
const decode = (text) => text.replace(/&(amp|quot|#39|#x27|lt|gt|nbsp);/g, (m) => ENTITIES[m]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/**
 * @param {{ dist: string, site: string }} options `dist` is the folder of built files
 *   (dist/client); `site` is the origin the build was made for, without a trailing slash.
 */
export function checkSeo({ dist, site }) {
  const errors = [];
  const warnings = [];
  const files = walk(dist);
  const htmlFiles = files.filter((file) => file.endsWith('.html'));

  /** /faq/index.html is the page /faq; index.html is /. */
  const pathOf = (file) => {
    const rel = relative(dist, file).replace(/\\/g, '/');
    if (rel === 'index.html') return '/';
    return '/' + rel.replace(/\/index\.html$/, '');
  };
  const urlOf = (path) => (path === '/' ? `${site}/` : site + path);
  const attr = (html, re) => {
    const match = html.match(re);
    return match ? decode(match[1]) : undefined;
  };

  const html = new Map(htmlFiles.map((file) => [pathOf(file), readFileSync(file, 'utf8')]));
  const pages = new Set(html.keys());
  const idsOn = new Map([...html].map(([path, source]) => [path, new Set([...source.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
  const isServed = (path) =>
    pages.has(path) ||
    SERVER_PAGES.includes(path) ||
    SERVER_PAGE_PREFIXES.some((prefix) => path.startsWith(prefix)) ||
    SERVED_ELSEWHERE.some((prefix) => path === prefix.replace(/\/$/, '') || path.startsWith(prefix));

  // The sitemap writes the home page as the bare origin, which is the same address as "/".
  const sitemapList = files
    .filter((file) => /sitemap-\d+\.xml$/.test(file))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))
    .map((url) => (url === site ? `${site}/` : url));
  const sitemapUrls = new Set(sitemapList);
  for (const url of sitemapUrls) {
    if (sitemapList.filter((other) => other === url).length > 1) errors.push(`sitemap: lists ${url} more than once`);
  }

  const titles = new Map();
  const descriptions = new Map();

  for (const [path, source] of html) {
    // The error page is checked for its own rule only: it must stay out of search results.
    if (path === '/404.html' || path === '/404') {
      if (!/<meta name="robots" content="noindex/.test(source)) errors.push(`${path}: the error page must be noindex`);
      if (/<link rel="canonical"/.test(source)) errors.push(`${path}: the error page must not carry a canonical`);
      continue;
    }
    if (/http-equiv="refresh"/i.test(source)) continue;

    const where = `${path}:`;
    const noindex = /<meta name="robots" content="noindex/.test(source);
    const title = attr(source, /<title>([^<]*)<\/title>/);
    const description = attr(source, /<meta name="description" content="([^"]*)"/);
    const canonical = attr(source, /<link rel="canonical" href="([^"]*)"/);
    const ogImage = attr(source, /<meta property="og:image" content="([^"]*)"/);
    const h1s = (source.match(/<h1[\s>]/g) || []).length;

    if (!title) errors.push(`${where} no <title>`);
    else {
      if (title.length > 60) warnings.push(`${where} title is ${title.length} characters: ${title}`);
      if (titles.has(title)) errors.push(`${where} same title as ${titles.get(title)}`);
      titles.set(title, path);
    }

    if (!description) errors.push(`${where} no meta description`);
    else {
      if (description.length < 70 || description.length > 170) {
        warnings.push(`${where} description is ${description.length} characters`);
      }
      if (!noindex) {
        if (descriptions.has(description)) errors.push(`${where} same description as ${descriptions.get(description)}`);
        descriptions.set(description, path);
      }
    }

    if (h1s !== 1) errors.push(`${where} has ${h1s} <h1> elements, wants exactly 1`);

    if (noindex) {
      if (canonical) errors.push(`${where} is noindex but carries a canonical`);
      if (sitemapUrls.has(urlOf(path))) errors.push(`${where} is noindex but listed in the sitemap`);
    } else {
      if (canonical !== urlOf(path)) errors.push(`${where} canonical is ${canonical}, wants ${urlOf(path)}`);
      if (!sitemapUrls.has(urlOf(path))) errors.push(`${where} indexable but not in the sitemap`);
    }

    if (!ogImage) errors.push(`${where} no share image (og:image)`);
    else if (ogImage.startsWith(site)) {
      const local = ogImage.slice(site.length).split('?')[0];
      if (!existsSync(join(dist, local))) errors.push(`${where} share image ${local} does not exist`);
    }

    for (const block of source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        JSON.parse(block[1]);
      } catch {
        errors.push(`${where} a JSON-LD block is not valid JSON`);
      }
    }

    // Heading order: no jumps of more than one level down.
    const levels = [...source.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1] + 1) {
        warnings.push(`${where} heading jumps from h${levels[i - 1]} to h${levels[i]}`);
        break;
      }
    }

    // Internal links: each must reach a real page, at its one address, and a real anchor on it.
    for (const match of source.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
      const href = decode(match[1]);
      if (!href.startsWith('/') && !href.startsWith('#')) continue;
      if (href.startsWith('//')) continue;
      const [beforeHash, hash = ''] = href.split('#');
      const target = beforeHash.split('?')[0] || path;

      if (/\.[a-z0-9]+$/i.test(target) && !pages.has(target)) {
        if (!existsSync(join(dist, target)) && !isServed(target)) errors.push(`${where} links to missing file ${target}`);
        continue;
      }
      if (target !== '/' && target.endsWith('/')) {
        errors.push(`${where} links to ${target}, which redirects to ${target.replace(/\/+$/, '')}`);
        continue;
      }
      if (!isServed(target)) {
        errors.push(`${where} links to ${target}, which is not a page`);
        continue;
      }
      if (hash && pages.has(target) && !idsOn.get(target).has(hash)) {
        errors.push(`${where} links to ${target}#${hash}, but ${target} has no element with that id`);
      }
    }
  }

  for (const url of sitemapUrls) {
    const path = url === `${site}/` ? '/' : url.replace(site, '');
    if (!url.startsWith(site)) errors.push(`sitemap: lists ${url}, which is on another site`);
    else if (path !== '/' && path.endsWith('/')) errors.push(`sitemap: lists ${url} with a trailing slash`);
    else if (!pages.has(path) && !SERVER_PAGES.includes(path)) errors.push(`sitemap: lists ${url}, which is not a page`);
  }
  for (const path of SERVER_PAGES) {
    if (!sitemapUrls.has(urlOf(path))) errors.push(`${path}: indexable but not in the sitemap`);
  }

  // The schools' pages reach search engines only through their own sitemap, so the index must name it.
  const indexFile = join(dist, 'sitemap-index.xml');
  const sitemapIndex = existsSync(indexFile) ? readFileSync(indexFile, 'utf8') : '';
  if (!sitemapIndex.includes(`<loc>${site}/sitemap-schools.xml</loc>`)) {
    errors.push('sitemap-index.xml does not name /sitemap-schools.xml (customSitemaps in astro.config.mjs)');
  }

  const robots = existsSync(join(dist, 'robots.txt')) ? readFileSync(join(dist, 'robots.txt'), 'utf8') : '';
  if (!robots) errors.push('robots.txt is missing');
  else if (!/^Sitemap:\s*\S+\/sitemap-index\.xml\s*$/m.test(robots)) errors.push('robots.txt does not name the sitemap');

  if (!existsSync(join(dist, 'llms.txt'))) errors.push('llms.txt is missing');
  else {
    const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
    for (const match of llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
      if (!match[1].startsWith(site)) continue;
      const path = (match[1].slice(site.length).split('#')[0].split('?')[0] || '/').replace(/(.)\/$/, '$1');
      if (!isServed(path) && !existsSync(join(dist, path))) {
        errors.push(`llms.txt: links to ${match[1]}, which is not a page`);
      }
    }
  }

  return {
    errors: [...new Set(errors)],
    warnings: [...new Set(warnings)],
    pages: pages.size,
    inSitemap: sitemapUrls.size,
  };
}

/** Prints the result; true when there are no errors. */
export function reportSeo(result, log = console) {
  for (const warning of result.warnings) log.warn(`  warn  ${warning}`);
  for (const error of result.errors) log.error(`  error ${error}`);
  log.log(
    `check-seo: ${result.pages} pages, ${result.inSitemap} in the sitemap, ${result.errors.length} errors, ${result.warnings.length} warnings.`
  );
  return result.errors.length === 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = fileURLToPath(new URL('../dist/client/', import.meta.url));
  const site = (process.env.PUBLIC_SITE_URL || 'https://newdryve.com').replace(/\/$/, '');
  if (!existsSync(dist)) {
    console.error(`check-seo: ${dist} does not exist. Run the build first.`);
    process.exit(1);
  }
  if (!reportSeo(checkSeo({ dist, site }))) process.exit(1);
}
