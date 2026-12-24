/**
 * GET /sitemap-schools.xml: the address of each driving school's own page.
 *
 * Those pages are rendered on request from the live list, so the build cannot
 * list them in sitemap-0.xml; this sitemap is rendered on request too, and
 * sitemap-index.xml names it (customSitemaps in astro.config.mjs). A school
 * that joins the app is listed here within five minutes, with no deploy.
 *
 * No lastmod: a page's free times change all day, and search engines only
 * trust a date that means the page was reviewed.
 */
import type { APIRoute } from 'astro';
import { getNorwichAvailability } from '../lib/norwich-availability';
import { schoolPages } from '../lib/school-pages';
import { abs } from '../lib/seo';

export const prerender = false;

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async () => {
  const data = await getNorwichAvailability();
  // No list at all means "unknown", not "no schools": say so, and search engines keep what they have.
  if (!data) return new Response(null, { status: 503, headers: { 'Retry-After': '120', 'Cache-Control': 'no-store' } });

  const urls = schoolPages(data.listings).map((page) => `  <url><loc>${escapeXml(abs(page.path))}</loc></url>`);
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300' },
  });
};
