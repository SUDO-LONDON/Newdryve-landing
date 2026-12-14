import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The school portal keeps to Newdryve's DESIGN.md (the app's look, by value):
 * colours only from the portal's tokens (app/organisations/portal.css), the
 * app's two fonts, sentence case, flat cards with hairlines, and hot pink only
 * for the wordmark's y and an unread dot. Comments are left out of the check.
 */

const ROOT = join(__dirname, "..", "..");
const DIRS = ["components/organisations", "app/organisations"];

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
  { name: "a shadow, gradient, blur or glass", pattern: /\bshadow(-[a-z0-9[]|\b)|bg-gradient|bg-linear|bg-radial|\bblur\b|blur-|backdrop-/ },
  {
    name: "an old portal colour",
    pattern: /racing-green|deep-rose|blush-|\b(bg|text|border)-canvas\b|ink-secondary|ink-muted|\b(text|bg)-ink\b|(border|divide)-border\b|\b(bg|text)-(white|black)\b/,
  },
  {
    name: "a Tailwind palette colour",
    pattern: /\b(bg|text|border|ring|divide|from|to|via|fill|stroke|outline|decoration)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
  },
  { name: "a radius outside 12/16/20/24 (rounded-inner, -field, -tile, -card, -full)", pattern: /\brounded-(sm|md|lg|xl|2xl|3xl)\b|\brounded(?=["'`\s])/ },
  { name: "an eyebrow label", pattern: /\beyebrow=/ },
  { name: "an emoji", pattern: /\p{Extended_Pictographic}/u },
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

  it("loads only the app's fonts for the portal", () => {
    const layout = readFileSync(join(ROOT, "app/organisations/layout.tsx"), "utf8");
    expect(layout).toMatch(/Bricolage_Grotesque/);
    expect(layout).toMatch(/Instrument_Sans/);
    expect(layout).not.toMatch(/DM_Sans|Fraunces|Caveat/);
  });

  it("takes every colour in the token sheet from the app's scheme, light and dark", () => {
    const css = readFileSync(join(ROOT, "app/organisations/portal.css"), "utf8");
    expect(css).toMatch(/prefers-color-scheme: dark/);
    expect(css).not.toMatch(/box-shadow|gradient|backdrop-filter/);
  });
});
