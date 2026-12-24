// @ts-check
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://newdryve.com').replace(/\/$/, '');
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const DIST = fileURLToPath(new URL('./dist/client/', import.meta.url));

/** Pages kept out of search results (they carry noindex), so also out of the sitemap. */
const NOT_IN_SITEMAP = ['/terms', '/reset-password', '/datadeletion', '/organisations', '/404'];

/**
 * A URL's path with no trailing slash ("/" for the home page).
 * @param {string} url
 */
const pathOf = (url) => new URL(url).pathname.replace(/\/+$/, '') || '/';

/**
 * When a page last changed, for the sitemap's lastmod. Search engines only
 * trust lastmod if it is true, so a page gets one only where there is a real
 * date for it:
 * - a content page (town, test centre, guide) carries the date it was last
 *   reviewed in its head (og:updated_time, from lastReviewed in src/content);
 * - any other page uses the date its source file last changed in git, when
 *   the build has full git history. A shallow clone or a build with no .git
 *   (Railway) has no true date, so those pages get no lastmod there.
 */
const gitHistory = (() => {
  try {
    const shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] });
    return shallow.toString().trim() === 'false';
  } catch {
    return false;
  }
})();

/**
 * @param {string} path
 * @returns {string | undefined} YYYY-MM-DD
 */
function lastModified(path) {
  const built = `${DIST}${path === '/' ? '' : path.slice(1) + '/'}index.html`;
  if (existsSync(built)) {
    const reviewed = readFileSync(built, 'utf8').match(/<meta property="og:updated_time" content="(\d{4}-\d{2}-\d{2})"/);
    if (reviewed) return reviewed[1];
  }
  if (!gitHistory) return undefined;
  const source = path === '/' ? 'src/pages/index.astro' : `src/pages${path}.astro`;
  if (!existsSync(`${ROOT}${source}`)) return undefined;
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', source], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] });
    return date.toString().trim() || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Runs scripts/check-seo.mjs on the finished build and fails it on an error.
 * It is an integration, not a step in the npm script, so it runs however the
 * build is started. Listed after the sitemap, which it reads.
 */
function seoCheck() {
  return {
    name: 'newdryve-seo-check',
    hooks: {
      'astro:build:done': async () => {
        const { checkSeo, reportSeo } = await import('./scripts/check-seo.mjs');
        if (!reportSeo(checkSeo({ dist: DIST, site: SITE_URL }))) {
          throw new Error('SEO check failed: fix the errors above (rules are in scripts/check-seo.mjs).');
        }
      },
    },
  };
}

export default defineConfig({
  site: SITE_URL,
  // Every page has one address, with no trailing slash (/faq, not /faq/); the
  // server redirects the slash form to it. The home page is "/".
  trailingSlash: 'never',
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  // Static by default: every marketing page is prerendered to plain HTML at
  // build time. The two form endpoints opt out individually with
  // `export const prerender = false`, because they hold server-only secrets
  // (Resend + Supabase service role) and must never run in the browser.
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: [
    sitemap({
      // Each driving school's own page is rendered on request, so the build
      // cannot list it. /sitemap-schools.xml lists them live
      // (src/pages/sitemap-schools.xml.ts) and the index names it.
      customSitemaps: [`${SITE_URL}/sitemap-schools.xml`],
      // Keep private utility/legal noindex URLs out of XML sitemaps.
      // Instructor onboarding (/instructor/*, /connect/*,
      // /instructors/activate) moved to the Next app and is served by the
      // router in scripts/railway-start-landing.cjs, so Astro no longer
      // builds those pages and cannot emit them here.
      filter: (page) => {
        const pathname = pathOf(page);
        return !pathname.startsWith('/ops') && !NOT_IN_SITEMAP.includes(pathname);
      },
      // Sitemap entries use the same URL shape as the canonical tags: no
      // trailing slash, except the home page (https://newdryve.com/).
      serialize: (item) => {
        const path = pathOf(item.url);
        const lastmod = lastModified(path);
        return {
          ...item,
          url: path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`,
          ...(lastmod ? { lastmod } : {}),
        };
      },
    }),
    seoCheck(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  build: {
    inlineStylesheets: 'auto',
  },
});
