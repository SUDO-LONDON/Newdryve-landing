/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * IndexNow on deploy: once the landing router has started, tell Bing and the
 * other IndexNow search engines about every URL in the marketing sitemap, so
 * copy changes are recrawled in days rather than weeks. Google does not take
 * part (it reads the sitemap and Search Console).
 *
 * The key is public by design and must match apps/marketing/src/lib/
 * indexnow.ts and apps/marketing/public/<key>.txt (test/indexnow.test.ts).
 *
 * Skipped when INDEXNOW_DISABLED=1, or when PUBLIC_SITE_URL names another
 * host (a staging deploy). Never throws: a failed ping is only logged.
 */
const fs = require("node:fs");
const path = require("node:path");

const INDEXNOW_KEY = "bbee565c1fad534d47df83313d8f949f";
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const LIVE_HOST = "newdryve.com";
const SITEMAP_DIR = path.join(__dirname, "..", "apps", "marketing", "dist", "client");
/** Long enough for Astro to be serving the key file the engines fetch to verify. */
const START_DELAY_MS = 60_000;

function siteUrl(env = process.env) {
  return new URL(env.PUBLIC_SITE_URL || `https://${LIVE_HOST}`);
}

function enabled(env = process.env) {
  return env.INDEXNOW_DISABLED !== "1" && siteUrl(env).host === LIVE_HOST;
}

/** Every <loc> in the build's sitemap-N.xml files (not the index), on the live host only. */
function sitemapUrls(dir = SITEMAP_DIR) {
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => /^sitemap-\d+\.xml$/.test(f));
  } catch {
    return [];
  }
  const urls = new Set();
  for (const file of files) {
    const xml = fs.readFileSync(path.join(dir, file), "utf8");
    for (const match of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      try {
        if (new URL(match[1]).host === LIVE_HOST) urls.add(match[1]);
      } catch {
        /* not a URL: skip */
      }
    }
  }
  return [...urls];
}

function body(urls, env = process.env) {
  const site = siteUrl(env);
  return JSON.stringify({
    host: site.host,
    key: INDEXNOW_KEY,
    keyLocation: new URL(`/${INDEXNOW_KEY}.txt`, site).href,
    urlList: urls.slice(0, 10_000),
  });
}

async function submit(urls, { env = process.env, post } = {}) {
  if (!urls.length || !enabled(env)) return false;
  const send =
    post ||
    (async (url, payload) => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: payload,
        signal: AbortSignal.timeout(15_000),
      });
      return { status: res.status };
    });
  try {
    const { status } = await send(INDEXNOW_ENDPOINT, body(urls, env));
    const ok = status === 200 || status === 202;
    console.log(`[indexnow] submitted ${urls.length} URLs: HTTP ${status}`);
    return ok;
  } catch (err) {
    console.warn("[indexnow] submit failed:", err instanceof Error ? err.message : err);
    return false;
  }
}

/** Called by the router once it is listening. */
function submitSitemapAfterStart(env = process.env) {
  if (!enabled(env)) return;
  setTimeout(() => void submit(sitemapUrls(), { env }), START_DELAY_MS).unref();
}

module.exports = { INDEXNOW_KEY, INDEXNOW_ENDPOINT, enabled, sitemapUrls, body, submit, submitSitemapAfterStart };
