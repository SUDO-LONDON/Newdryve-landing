import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The school portal keeps to Newdryve's DESIGN.md (the app's look, by value):
 * colours only from the portal's tokens (app/organisations/portal.css), the
 * app's two fonts, sentence case, flat cards with hairlines, and hot pink only
 * for the wordmark's y and an unread dot. Comments are left out of the check.
 *
 * Three things differ from the app, by the owner's decision of 15 Dec 2026 so
 * the calendar reads as a desktop calendar: a soft lift under pop-ups and the
 * Create button (two tokens, nowhere else), one strong colour per instructor
 * (eight tokens, on the calendar only), and 8px corners on a lesson.
 */

const ROOT = join(__dirname, "..", "..");
// The instructor portal (/instructors/portal) and the founders' ops portal (/ops) have the same look and the same rules.
const DIRS = ["components/organisations", "app/organisations", "components/instructor-portal", "app/instructors/portal", "components/ops", "app/ops"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "design-preview" ? [] : files(path);
    return /\.(tsx|ts)$/.test(name) ? [path] : [];
  });
}

const stripComments = (source: string) =>
  source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

const SOURCES = DIRS.flatMap((dir) => files(join(ROOT, dir))).map((path) => ({
  file: relative(ROOT, path),
  code: stripComments(readFileSync(path, "utf8")),
}));

const RULES: Array<{ name: string; pattern: RegExp }> = [
  { name: "a colour literal (use a token)", pattern: /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/ },
  { name: "an old font", pattern: /font-display|font-serif|Fraunces|DM_Sans|DM Sans/ },
  { name: "an uppercase or tracked label", pattern: /\buppercase\b|tracking-(wide|wider|widest)\b|tracking-\[(?!-)/ },
  // shadow-pop and shadow-raise are the two lifts the owner allowed; where they may be used is checked below.
  { name: "a shadow, gradient, blur or glass", pattern: /\bshadow(?!-(?:pop|raise)\b)(-[a-z0-9[]|\b)|bg-gradient|bg-linear|bg-radial|\bblur\b|blur-|backdrop-/ },
  {
    name: "an old portal colour",
    pattern: /racing-green|deep-rose|blush-|gradient-bg|hero-bg|\b(bg|text|border)-canvas\b|ink-secondary|ink-muted|\b(text|bg)-ink\b|(border|divide)-border\b|\b(bg|text)-(white|black)\b/,
  },
  {
    name: "a Tailwind palette colour",
    pattern: /\b(bg|text|border|ring|divide|from|to|via|fill|stroke|outline|decoration)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
  },
  { name: "a radius outside 12/16/20/24 (rounded-inner, -field, -tile, -card, -full)", pattern: /\brounded-(sm|md|lg|xl|2xl|3xl)\b|\brounded(?=["'`\s])/ },
  { name: "an eyebrow label", pattern: /\beyebrow=/ },
  { name: "an emoji", pattern: /\p{Extended_Pictographic}/u },
  // The portal is light only (the owner's decision of 14 Dec 2026).
  { name: "a dark-mode variant (the portal is light only)", pattern: /\bdark:|nd-light/ },
];

describe("school portal design rules", () => {
  it("finds the portal's files", () => {
    expect(SOURCES.length).toBeGreaterThan(30);
  });

  for (const rule of RULES) {
    it(`has no ${rule.name}`, () => {
      const hits = SOURCES.flatMap(({ file, code }) =>
        code.split("\n").flatMap((line, index) => (rule.pattern.test(line) ? [`${file}:${index + 1}: ${line.trim()}`] : []))
      );
      expect(hits).toEqual([]);
    });
  }

  it("keeps hot pink to the wordmark's y and the unread dot", () => {
    const hot = SOURCES.filter(({ code }) => /\b(bg|text|border)-hot\b/.test(code)).map(({ file }) => file).sort();
    expect(hot).toEqual(["components/organisations/NotificationBell.tsx", "components/organisations/ui/index.tsx"]);
    const bell = SOURCES.find(({ file }) => file.endsWith("NotificationBell.tsx"))!.code;
    expect(bell.match(/\b(bg|text|border)-hot\b/g)).toEqual(["bg-hot"]);
  });

  const using = (pattern: RegExp) => SOURCES.filter(({ code }) => pattern.test(code)).map(({ file }) => file).sort();

  it("keeps the two lifts to pop-ups and the Create button", () => {
    expect(using(/\bshadow-(pop|raise)\b/)).toEqual([
      "components/organisations/BookingForm.tsx",
      "components/organisations/CalendarBoard.tsx",
      "components/organisations/ui/Overlay.tsx",
    ]);
    // The raised lift is the Create button's alone.
    expect(using(/\bshadow-raise\b/)).toEqual(["components/organisations/CalendarBoard.tsx"]);
  });

  it("keeps a lesson's 8px corners and the instructor colours to the calendar", () => {
    expect(using(/\brounded-event\b/)).toEqual(["components/instructor-portal/InstructorCalendar.tsx", "components/organisations/CalendarBoard.tsx"]);
    expect(using(/\b(bg|text|border)-cal-\d\b|\bon-cal\b/)).toEqual(["components/organisations/CalendarBoard.tsx"]);
  });

  it("loads only the app's fonts for the portal", () => {
    const layout = readFileSync(join(ROOT, "app/organisations/layout.tsx"), "utf8");
    expect(layout).toMatch(/\bportalFontVariables\b/);
    expect(layout).not.toMatch(/next\/font|DM_Sans|Fraunces|Caveat/);
    const fonts = readFileSync(join(ROOT, "components/instructor/fonts.ts"), "utf8");
    const portal = fonts.match(/export const portalFontVariables = `([^`]*)`/);
    expect(portal?.[1]).toBe("${bricolage.variable} ${instrumentSans.variable}");
    expect(fonts).toMatch(/const bricolage = localFont\(\{\s*src: "[^"]*\/bricolage-grotesque-latin\.woff2"/);
    expect(fonts).toMatch(/const instrumentSans = localFont\(\{\s*src: "[^"]*\/instrument-sans-latin\.woff2"/);
  });

  // Google sometimes answers a build with a kind of font link Turbopack cannot
  // read ("next/font/google queries have exactly one entry"), and the release
  // fails. The files are ours: assets/fonts.
  it("never downloads a font while building", () => {
    const sources = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return sources(path);
        return /\.(tsx?|css)$/.test(name) ? [path] : [];
      });
    const downloading = ["app", "components", "lib"]
      .flatMap((dir) => sources(join(ROOT, dir)))
      .filter((path) => /next\/font\/google|fonts\.(googleapis|gstatic)\.com/.test(readFileSync(path, "utf8")))
      .map((path) => relative(ROOT, path));
    expect(downloading).toEqual([]);

    const css = readFileSync(join(ROOT, "app/fonts.css"), "utf8");
    const used = [...css.matchAll(/url\("\.\.\/assets\/fonts\/([^"]+)"\)/g)].map((match) => match[1]!);
    expect(used.length).toBeGreaterThan(0);
    const stored = readdirSync(join(ROOT, "assets/fonts"));
    expect(used.filter((name) => !stored.includes(name))).toEqual([]);
  });

  it("takes every colour in the token sheet from the app's light scheme, with no dark mode", () => {
    const css = readFileSync(join(ROOT, "app/organisations/portal.css"), "utf8");
    expect(css).not.toMatch(/prefers-color-scheme/);
    expect(css).not.toMatch(/nd-light|color-scheme: dark/);
    expect(css).toMatch(/--nd-paper: #FBFAF6;/);
    expect(css).toMatch(/--nd-card: #FFFFFF;/);
    expect(css).not.toMatch(/box-shadow|gradient|backdrop-filter/);
    // The 15 Dec 2026 allowances, and no more of them.
    expect(css.match(/--nd-lift-[a-z]+(?=:)/g)).toEqual(["--nd-lift-pop", "--nd-lift-raise"]);
    expect(css.match(/--nd-cal-\d+(?=:)/g)).toHaveLength(8);
  });

  it("gives every instructor colour enough contrast for white text (4.5:1)", () => {
    const css = readFileSync(join(ROOT, "app/organisations/portal.css"), "utf8");
    const luminance = (hex: string) => {
      const [r, g, b] = [0, 2, 4].map((at) => {
        const c = parseInt(hex.slice(at, at + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const colours = [...css.matchAll(/--nd-cal-\d+: #([0-9A-Fa-f]{6});/g)].map((match) => match[1]!);
    expect(colours).toHaveLength(8);
    for (const hex of colours) expect(1.05 / (luminance(hex) + 0.05), `#${hex} with white`).toBeGreaterThanOrEqual(4.5);
  });
});
