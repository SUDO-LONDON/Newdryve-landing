/**
 * Generates the social share cards (1200 x 630) from scripts/og.html:
 *   public/og.png               the learner card
 *   public/og/instructors.png   the instructor card
 * It renders in a real browser (Playwright's Chromium) because the cards use
 * the brand's Google Fonts, which sharp can't load.
 *
 * Re-run with:
 *   node scripts/generate-og.mjs               both cards
 *   node scripts/generate-og.mjs instructors   one card (learner or instructors)
 * then bump that card's version in SHARE_IMAGES (src/lib/seo.ts).
 *
 * Playwright isn't a dependency of this app. If it isn't installed, point
 * PLAYWRIGHT_MODULE at any installed copy, e.g.
 *   PLAYWRIGHT_MODULE=../../../Newdryve/node_modules/playwright node scripts/generate-og.mjs
 * and make sure a browser is installed (npx playwright install chromium).
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

const CARDS = {
  learner: { query: '', out: 'og.png' },
  instructors: { query: '?card=instructors', out: 'og/instructors.png' },
};

const wanted = process.argv[2] ? [process.argv[2]] : Object.keys(CARDS);
for (const name of wanted) {
  if (!CARDS[name]) {
    console.error(`Unknown card "${name}". Use one of: ${Object.keys(CARDS).join(', ')}.`);
    process.exit(1);
  }
}

let playwright;
try {
  playwright = require(process.env.PLAYWRIGHT_MODULE ? resolve(process.env.PLAYWRIGHT_MODULE) : 'playwright');
} catch {
  console.error('Playwright not found. Install it, or set PLAYWRIGHT_MODULE (see the comment at the top).');
  process.exit(1);
}

const browser = await playwright.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

for (const name of wanted) {
  const card = CARDS[name];
  const out = join(here, '..', 'public', card.out);
  mkdirSync(dirname(out), { recursive: true });
  await page.goto(pathToFileURL(join(here, 'og.html')).href + card.query, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out });
  console.log(`Wrote public/${card.out} (1200x630)`);
}

await browser.close();
