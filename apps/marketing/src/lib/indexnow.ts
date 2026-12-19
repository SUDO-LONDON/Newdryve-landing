/**
 * IndexNow: tells Bing (which feeds ChatGPT search and Copilot), Yandex,
 * Seznam, Naver and Yep that a page changed, so they recrawl it soon rather
 * than whenever they next pass. Google does not take part; it reads the
 * sitemap and Search Console.
 *
 * The key is public by design: search engines check that
 * https://newdryve.com/<key>.txt holds it, which proves the site sent the
 * ping. The same key is in scripts/indexnow.cjs (the deploy-time ping) and
 * public/<key>.txt; test/indexnow.test.ts keeps the three in step.
 *
 * Pings are sent only from a production build whose site is newdryve.com
 * (never from `astro dev`), and never when INDEXNOW_DISABLED=1. A failed ping is logged and
 * otherwise ignored: it never affects a page.
 */
import { SITE_URL } from '../config/site';

export const INDEXNOW_KEY = 'bbee565c1fad534d47df83313d8f949f';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const LIVE_HOST = 'newdryve.com';

export type IndexNowPost = (url: string, body: string) => Promise<{ status: number }>;

const defaultPost: IndexNowPost = async (url, body) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  return { status: res.status };
};

export function indexNowEnabled(
  env: Record<string, string | undefined> = process.env,
  siteUrl = SITE_URL,
  productionBuild: boolean = import.meta.env.PROD
): boolean {
  return productionBuild && env.INDEXNOW_DISABLED !== '1' && new URL(siteUrl).host === LIVE_HOST;
}

/** The request body for these paths ("/driving-lessons/norwich", ...). */
export function indexNowBody(paths: string[], siteUrl = SITE_URL): string {
  const site = new URL(siteUrl);
  return JSON.stringify({
    host: site.host,
    key: INDEXNOW_KEY,
    keyLocation: new URL(`/${INDEXNOW_KEY}.txt`, site).href,
    urlList: [...new Set(paths)].map((p) => new URL(p, site).href),
  });
}

/** Sends the ping; true when IndexNow accepted it (200 or 202). Never throws. */
export async function submitToIndexNow(
  paths: string[],
  options: { post?: IndexNowPost; env?: Record<string, string | undefined> } = {}
): Promise<boolean> {
  if (!paths.length || !indexNowEnabled(options.env)) return false;
  try {
    const { status } = await (options.post ?? defaultPost)(INDEXNOW_ENDPOINT, indexNowBody(paths));
    const ok = status === 200 || status === 202;
    if (!ok) console.warn(`[indexnow] ping answered ${status} for ${paths.join(', ')}`);
    return ok;
  } catch (err) {
    console.warn('[indexnow] ping failed:', err instanceof Error ? err.message : err);
    return false;
  }
}
